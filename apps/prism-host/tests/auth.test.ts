import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createSession } from '@prism/auth';
import { loadTasks, saveTasks } from '@prism/mock';
import { returnPath } from '../src/router/auth';
import { readFavoritePages, readRecentPages, recordPageVisit, saveFavoritePages } from '../src/router/home';
import { syncAccountCache } from '../src/session/cache';
import { httpSession } from '../src/session/configuration';
import { createDemoApi, demoAccount } from '../src/session/demo';

function mockSession(t: TestContext) {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    const storage = new Map<string, string>();
    Object.defineProperty(globalThis, 'sessionStorage', {
        configurable: true,
        value: {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => storage.set(key, value),
            removeItem: (key: string) => storage.delete(key),
        },
    });
    t.after(() => {
        if (original) {
            Object.defineProperty(globalThis, 'sessionStorage', original);
        } else {
            Reflect.deleteProperty(globalThis, 'sessionStorage');
        }
    });
    return storage;
}

test('模拟登录仅忽略用户名两端空白；刷新保留本人缓存，退出后只保留偏好', async (t) => {
    const storage = mockSession(t);
    const { username, password } = demoAccount;
    storage.set('mortal:mock:signed-in', '1');
    const session = createSession(createDemoApi(0));
    await session.restore();
    assert.equal(session.phase.value, 'anonymous');
    await assert.rejects(session.signIn({ username, password: `${password} ` }), { kind: 'unauthorized' });
    await session.signIn({ username: `  ${username} `, password });
    assert.equal(session.hasRole('admin'), true);
    syncAccountCache(session.snapshot.value?.user.id);
    const initial = loadTasks();
    assert.ok(initial.length > 0);
    saveTasks([]);
    storage.set('prism:tabs', '[]');
    recordPageVisit('prism-tasks:list');
    saveFavoritePages(['prism-tasks:board', 'prism-library:form']);
    storage.set('prism:screen-lock', 'locked');
    storage.set('prism:notifications', '[]');
    storage.set('prism:zone', 'UTC');
    const restored = createSession(createDemoApi(), { onEnd: () => syncAccountCache() });
    await restored.restore();
    assert.deepEqual(restored.snapshot.value, session.snapshot.value);
    syncAccountCache(restored.snapshot.value?.user.id);
    assert.deepEqual(loadTasks(), []);
    assert.equal(storage.has('prism:screen-lock'), true);
    assert.deepEqual(readRecentPages(), ['prism-tasks:list']);
    assert.deepEqual(readFavoritePages(), ['prism-tasks:board', 'prism-library:form']);
    await restored.signOut();
    assert.deepEqual([...storage], [['prism:zone', 'UTC']]);
    assert.deepEqual(loadTasks(), initial);
});

test('切换身份不沿用上一个账号的任务、标签与收藏；生产缺少配置不回退演示登录', (t) => {
    const storage = mockSession(t);
    syncAccountCache('first');
    saveTasks([]);
    storage.set('prism:tabs', '[]');
    recordPageVisit('prism-tasks:list');
    saveFavoritePages(['prism-tasks:board']);
    syncAccountCache('second');
    assert.equal(storage.has('prism:tabs'), false);
    assert.deepEqual(readRecentPages(), []);
    assert.deepEqual(readFavoritePages(), []);
    assert.ok(loadTasks().length > 0);
    const origin = 'https://shell.example.com';
    const config = {
        VITE_SESSION_MODE: 'http',
        VITE_API_BASE_URL: '/api',
        VITE_SESSION_SIGN_IN: '/login',
        VITE_SESSION_CURRENT: '/me',
        VITE_SESSION_SIGN_OUT: '/logout',
    };
    assert.ok(httpSession(config, origin));
    for (const field of Object.keys(config)) {
        assert.equal(httpSession({ ...config, [field]: '' }, origin), undefined);
    }
    assert.equal(httpSession({ ...config, VITE_SESSION_MODE: 'mock' }, origin), undefined);
    assert.equal(httpSession({ ...config, VITE_API_BASE_URL: 'file:' }, origin), undefined);
});

test('旧任务补上普通优先级，异常扩展字段不影响其他任务或合法闰日', (t) => {
    const storage = mockSession(t);
    const legacy = { id: 11, title: '原有任务', done: false };
    storage.set(
        'mortal:mock:tasks',
        JSON.stringify([
            legacy,
            { ...legacy, id: 12, priority: 'invalid', inProgress: 'yes', dueDate: '2025-02-29' },
            { ...legacy, id: 13, priority: 'high', inProgress: true, dueDate: '2024-02-29' },
        ]),
    );
    const tasks = loadTasks();
    assert.deepEqual(
        tasks.map(({ id, title, priority, inProgress, dueDate }) => [id, title, priority, inProgress, dueDate]),
        [
            [11, '原有任务', 'normal', false, undefined],
            [12, '原有任务', 'normal', false, undefined],
            [13, '原有任务', 'high', true, '2024-02-29'],
        ],
    );
    saveTasks(tasks);
    assert.deepEqual(loadTasks(), tasks);
});

test('异常任务缓存被清除，恢复的任务不会污染下一次加载', (t) => {
    const storage = mockSession(t);
    const initial = loadTasks();
    for (const invalid of ['{', '[{"id":1,"title":"任务","done":"false"}]']) {
        storage.set('mortal:mock:tasks', invalid);
        const tasks = loadTasks();
        assert.deepEqual(tasks, initial);
        assert.equal(storage.size, 0);
        tasks[0].title = '编辑恢复的副本';
        assert.deepEqual(loadTasks(), initial);
    }
});

const modules = [{ basePath: '/app/desk', legacyBasePath: '/app/old-desk' }];

test('组件库独立后，工作台两代书签都保留查询串和锚点，且不能匹配相似页面', () => {
    const sources = [{ basePath: '/workbench', legacyBasePath: '/app/mortal-sub-demo01' }, { basePath: '/library' }];
    assert.equal(returnPath('/workbench/controls?x=1#example', sources), '/library/controls?x=1#example');
    assert.equal(returnPath('/app/mortal-sub-demo01/icons/?n=home#api', sources), '/library/icons?n=home#api');
    assert.equal(returnPath('/workbench/icons-next', sources), '/workbench/icons-next');
});

test('旧登录链接转换为新前缀，保留子页面、重复查询参数和锚点', () => {
    assert.equal(returnPath('/app/old-desk/', modules), '/app/desk');
    assert.equal(
        returnPath('/app/old-desk/icons?name=a%2Fb&name=b#preview', modules),
        '/app/desk/icons?name=a%2Fb&name=b#preview',
    );
    assert.equal(returnPath('/app/old-desk-next', modules), '/');
    assert.equal(returnPath('/app/old-desk/../disabled', modules), '/');
});

test('登录后回到宿主首页或已启用模块，保留查询串和锚点', () => {
    for (const path of ['/', '/?from=login#apps', '/app/desk', '/app/desk/icons?name=home#preview']) {
        assert.equal(returnPath(path, modules), path);
    }
});

test('无效回跳地址、未启用模块、相似前缀和外部地址均回到首页', () => {
    for (const path of [
        undefined,
        ['/app/desk'],
        '/login',
        '/app/desk-next',
        '/app/disabled',
        '/app/desk/../disabled',
        'https://example.org/app/desk',
        '//example.org/app/desk',
        '/\\example.org/app/desk',
        '/\n/example.org/app/desk',
        '/\t/[',
    ]) {
        assert.equal(returnPath(path, modules), '/');
    }
});
