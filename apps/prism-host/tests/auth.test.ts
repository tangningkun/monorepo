import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createApp } from 'vue';
import { createSession } from '@prism/auth';
import { loadNotifications, loadTasks, saveNotifications, saveTasks } from '@prism/mock';
import { installStores } from '@prism/stores';
import type { ShellPage } from '../src/modules/registry';
import { returnPath } from '../src/router/auth';
import { readFavoritePages, readRecentPages, recordPageVisit, saveFavoritePages } from '../src/router/home';
import { tabsKey } from '../src/router/tabs';
import { syncAccountCache, watchAccountCache } from '../src/session/cache';
import { httpSession } from '../src/session/configuration';
import { createDemoApi, demoAccount } from '../src/session/demo';
import { useAppStore } from '../src/stores/app';
import { notificationSourceKey, useNotificationStore } from '../src/stores/notifications';
import { usePreferencesStore } from '../src/stores/preferences';
import { useTabsStore } from '../src/stores/tabs';

/** 用独立内存映射记录缓存读写，测试结束时恢复原来的浏览器存储。 */
function mockStorage(t: TestContext, name: 'localStorage' | 'sessionStorage' = 'sessionStorage') {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    const storage = new Map<string, string>();
    Object.defineProperty(globalThis, name, {
        configurable: true,
        value: {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => storage.set(key, value),
            removeItem: (key: string) => storage.delete(key),
        },
    });
    t.after(() => {
        if (original) {
            Object.defineProperty(globalThis, name, original);
        } else {
            Reflect.deleteProperty(globalThis, name);
        }
    });
    return storage;
}

/** 每个测试使用独立应用和显式通知源，结束时释放 Pinia 作用域。 */
function createTestStores(t: TestContext) {
    const app = createApp({}).provide(notificationSourceKey, { load: loadNotifications, save: saveNotifications });
    const stores = installStores(app);
    t.after(stores.dispose);
    return stores;
}

test('模拟登录仅忽略用户名两端空白；刷新保留本人缓存，退出后只保留偏好', async (t) => {
    const storage = mockStorage(t);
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
    const storage = mockStorage(t);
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

const TASK_PAGE = {
    key: 'prism-tasks:list',
    title: '任务列表',
    titleEn: 'Tasks',
    path: '/tasks/list',
    icon: 'tasks',
    pinned: false,
} satisfies ShellPage;
const USER_PAGE = { ...TASK_PAGE, key: 'prism-system:users', path: '/system/users', title: '用户管理' };

test('探测完成前访问 Host 页面不覆盖标签快照；目录变化后只保留获授权的在线页', (t) => {
    const storage = mockStorage(t);
    const stores = createTestStores(t);
    const tabs = useTabsStore(stores.pinia);
    const saved = JSON.stringify([{ key: TASK_PAGE.key, pinned: true, fullPath: '/tasks/list?filter=mine#active' }]);
    storage.set(tabsKey, saved);
    tabs.syncTabs([USER_PAGE], false, '/system/users?sort=name', USER_PAGE);
    assert.equal(storage.get(tabsKey), saved);
    tabs.syncTabs([], false, '/');
    assert.equal(tabs.tabs.length, 0);
    assert.equal(storage.get(tabsKey), saved);
    tabs.syncTabs([USER_PAGE], false, '/system/users?sort=name', USER_PAGE);
    tabs.syncTabs([TASK_PAGE, USER_PAGE], true, '/system/users?sort=name', USER_PAGE);
    assert.deepEqual(
        tabs.tabs.map(({ fullPath }) => fullPath),
        ['/tasks/list?filter=mine#active', '/system/users?sort=name'],
    );
    assert.equal(tabs.tabs[0].pinned, true);

    tabs.syncTabs([TASK_PAGE], true, USER_PAGE.path, USER_PAGE);
    assert.deepEqual(
        tabs.tabs.map(({ key }) => key),
        [TASK_PAGE.key],
    );
    assert.equal(storage.get(tabsKey), saved);
});

test('会话过期与退出同步清理内存工作区，保留已校验的设备偏好', async (t) => {
    const storage = mockStorage(t);
    const local = mockStorage(t, 'localStorage');
    local.set('prism:zone', 'Europe/London');
    local.set('prism:collapsed', '1');
    const stores = createTestStores(t);
    const tabs = useTabsStore(stores.pinia);
    const layout = useAppStore(stores.pinia);
    const notifications = useNotificationStore(stores.pinia);
    const preferences = usePreferencesStore(stores.pinia);
    const session = createSession(createDemoApi(0));
    t.after(watchAccountCache(session, stores.resetAccount));

    storage.set('prism:demo-user', demoAccount.username);
    storage.set('prism:workspace-owner', demoAccount.username);
    const ownTabs = JSON.stringify([{ key: TASK_PAGE.key, pinned: true, fullPath: '/tasks/list?filter=mine' }]);
    storage.set(tabsKey, ownTabs);
    await session.restore();
    tabs.syncTabs([TASK_PAGE], true, '/');
    layout.isWorkspaceMaximized = true;
    notifications.load();
    notifications.notify('Temporary workspace message');
    assert.ok(notifications.unreadCount > 0);
    await session.refresh();
    assert.equal(storage.get(tabsKey), ownTabs);
    assert.equal(layout.isWorkspaceMaximized, true);

    const expired = { kind: 'unauthorized', status: 401, message: 'Unauthorized' };
    await assert.rejects(
        session.run(() => Promise.reject(expired)),
        expired,
    );
    assert.equal(tabs.tabs.length, 0);
    assert.equal(notifications.notifications.length, 0);
    assert.equal(notifications.notification, '');
    assert.equal(layout.isWorkspaceMaximized, false);
    assert.equal(storage.has(tabsKey), false);
    assert.equal(storage.has('prism:notifications'), false);
    assert.equal(preferences.timeZone, 'Europe/London');
    assert.equal(preferences.isSidebarCollapsed, true);

    await session.signIn({ ...demoAccount, username: 'reader' });
    tabs.syncTabs([TASK_PAGE], true, TASK_PAGE.path, TASK_PAGE);
    assert.equal(tabs.tabs[0].fullPath, TASK_PAGE.path);
    assert.equal(tabs.tabs[0].pinned, false);
    await session.signOut();
    assert.equal(tabs.tabs.length, 0);
    assert.equal(storage.has(tabsKey), false);
    assert.deepEqual(
        [...local],
        [
            ['prism:zone', 'Europe/London'],
            ['prism:collapsed', '1'],
        ],
    );
});

test('旧任务补上普通优先级，异常扩展字段不影响其他任务或合法闰日', (t) => {
    const storage = mockStorage(t);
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
    const storage = mockStorage(t);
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
