import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createModuleAccess } from '../src/modules/access';
import { createRegistry } from '../src/modules/registry';
import { indexModule, matchesSearch, resolvePageKeys } from '../src/modules/search';
import {
    clearRecentPages,
    favoritePagesKey,
    readFavoritePages,
    readRecentPages,
    recentPagesKey,
    recordPageVisit,
    saveFavoritePages,
} from '../src/router/home';

const { modules } = createRegistry([
    {
        name: 'desk',
        basePath: '/desk',
        title: '工作台',
        titleEn: 'Workbench',
        description: '处理每日工作',
        descriptionEn: 'Daily workspace',
        entry: 'https://desk.example.com',
        catalog: {
            defaultId: 'home',
            groups: [{ id: 'planning', title: '计划管理', titleEn: 'Planning' }],
            pages: [
                { id: 'home', path: 'home', title: '应用总览', titleEn: 'Overview' },
                { id: 'schedule', path: 'schedule', title: '日程中心', titleEn: 'Schedule', group: 'planning' },
            ],
        },
    },
    {
        name: 'tasks',
        basePath: '/tasks',
        title: '任务清单',
        titleEn: 'Tasks',
        description: '',
        entry: 'https://tasks.example.com',
        catalog: { defaultId: 'list', pages: [{ id: 'list', path: 'list', title: '任务列表', titleEn: 'List' }] },
    },
]);

/** 隔离首页收藏和最近访问缓存，暴露存储接口供写入失败场景替换。 */
function mockStorage(t: TestContext) {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    const storage = new Map<string, string>();
    const api = {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
            storage.set(key, value);
        },
        removeItem: (key: string) => {
            storage.delete(key);
        },
    };
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: api });
    t.after(() => {
        if (original) {
            Object.defineProperty(globalThis, 'sessionStorage', original);
        } else {
            Reflect.deleteProperty(globalThis, 'sessionStorage');
        }
    });
    return { storage, api };
}

test('首页和全局搜索共享双语应用、描述、分组、页面和路径的多词匹配', () => {
    const index = modules.flatMap(indexModule);
    /** 以页面键比较多语言检索结果，避免依赖界面标题。 */
    const find = (query: string) => index.filter(({ text }) => matchesSearch(text, query)).map(({ page }) => page.key);
    for (const query of [
        ' 工作台  Schedule ',
        'WORKBENCH planning',
        '计划管理 日程',
        '/desk/schedule',
        'daily Schedule',
    ]) {
        assert.deepEqual(find(query), ['desk:schedule']);
    }
    assert.deepEqual(find('   '), ['desk:home', 'desk:schedule', 'tasks:list']);
    assert.deepEqual(find('tasks schedule'), []);
    assert.deepEqual(find('missing'), []);
});

test('收藏和最近访问按 key 的顺序解析；撤权、离线和伪造地址均不能生成入口', () => {
    const keys = ['tasks:list', 'desk:schedule', 'desk:home', 'tasks:list', 'https://evil.example.com'];
    const allowed = createModuleAccess()(modules, ['desk:schedule', 'tasks:list']);
    const entries = resolvePageKeys(allowed.flatMap(indexModule), keys);
    assert.deepEqual(
        entries.map(({ page }) => page.path),
        ['/tasks/list', '/desk/schedule'],
    );
    assert.deepEqual(
        resolvePageKeys([allowed[0]].flatMap(indexModule), keys).map(({ page }) => page.key),
        ['desk:schedule'],
    );
    assert.deepEqual(resolvePageKeys([], keys), []);
    assert.deepEqual(
        resolvePageKeys(modules.flatMap(indexModule), keys).map(({ page }) => page.key),
        ['tasks:list', 'desk:schedule', 'desk:home'],
    );
    assert.equal(keys.length, 5);
});

test('收藏会话缓存保持顺序、去重并显式拒绝损坏数据，不擅自清除原记录', (t) => {
    const { storage } = mockStorage(t);
    assert.deepEqual(readFavoritePages(), []);
    saveFavoritePages(['desk:schedule', 'tasks:list', 'desk:schedule']);
    assert.deepEqual(readFavoritePages(), ['desk:schedule', 'tasks:list']);
    storage.set(favoritePagesKey, '["tasks:list","tasks:list"]');
    assert.deepEqual(readFavoritePages(), ['tasks:list']);
    for (const invalid of ['{', '{}', '["desk:home", 1]', '[""]']) {
        storage.set(favoritePagesKey, invalid);
        assert.throws(readFavoritePages);
        assert.equal(storage.get(favoritePagesKey), invalid);
    }
    saveFavoritePages([]);
    assert.deepEqual(readFavoritePages(), []);
});

test('存储读写和清空失败向调用方传播，已有收藏不被成功形态的回退覆盖', (t) => {
    const { storage, api } = mockStorage(t);
    saveFavoritePages(['tasks:list']);
    const failure = new Error('Storage unavailable');
    api.setItem = () => {
        throw failure;
    };
    assert.throws(
        () => saveFavoritePages(['desk:home']),
        (error) => error === failure,
    );
    assert.equal(storage.get(favoritePagesKey), '["tasks:list"]');
    api.getItem = () => {
        throw failure;
    };
    assert.throws(readFavoritePages, (error) => error === failure);
    api.removeItem = () => {
        throw failure;
    };
    assert.throws(clearRecentPages, (error) => error === failure);
});

test('最近访问保留五个唯一页面，清空不影响收藏', (t) => {
    mockStorage(t);
    saveFavoritePages(['desk:home']);
    for (const key of ['one', 'two', 'three', 'four', 'five', 'six', 'three']) {
        recordPageVisit(key);
    }
    assert.deepEqual(readRecentPages(), ['three', 'six', 'five', 'four', 'two']);
    clearRecentPages();
    assert.deepEqual(readRecentPages(), []);
    assert.deepEqual(readFavoritePages(), ['desk:home']);
});

test('最近访问读取失败或数据损坏时保留原记录，恢复可读后继续追加', (t) => {
    const { storage, api } = mockStorage(t);
    t.mock.method(console, 'warn', () => {});
    for (const invalid of ['{', '{}', '["desk:home", 1]']) {
        storage.set(recentPagesKey, invalid);
        assert.deepEqual(readRecentPages(), []);
        recordPageVisit('tasks:list');
        assert.equal(storage.get(recentPagesKey), invalid);
    }
    storage.set(recentPagesKey, '["desk:home"]');
    const getItem = api.getItem;
    api.getItem = () => {
        throw new Error('Storage unavailable');
    };
    recordPageVisit('tasks:list');
    assert.equal(storage.get(recentPagesKey), '["desk:home"]');
    api.getItem = getItem;
    recordPageVisit('tasks:list');
    assert.deepEqual(readRecentPages(), ['tasks:list', 'desk:home']);
});

test('最近访问写入失败仅告警，不影响已有记录', (t) => {
    const { api } = mockStorage(t);
    const warn = t.mock.method(console, 'warn', () => {});
    recordPageVisit('desk:home');
    api.setItem = () => {
        throw new Error('Quota exceeded');
    };
    assert.doesNotThrow(() => recordPageVisit('tasks:list'));
    assert.equal(warn.mock.callCount(), 1);
    assert.deepEqual(readRecentPages(), ['desk:home']);
});
