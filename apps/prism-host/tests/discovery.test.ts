import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createModuleAccess, isDenied, resolveTarget } from '../src/modules/access';
import { createDiscovery } from '../src/modules/discovery';
import { createNavigation } from '../src/router/navigation';
import { homePage } from '../src/router/home';
import { createRegistry, resolveSources, type ShellModule } from '../src/modules/registry';
import { createRouteRegistry } from '../src/router/registration';
import { restoreTabs } from '../src/router/tabs';

const desk = { name: 'desk', basePath: '/desk', entry: 'https://apps.example.com/desk', order: 10 };
const tasks = { name: 'tasks', basePath: '/tasks', entry: 'https://apps.example.com/tasks', order: 20 };
const metadata = { title: '工作台', description: '演示' };
const catalog = {
    defaultId: 'home',
    pages: [
        { id: 'about', path: 'about', title: '信息' },
        { id: 'home', path: 'home', title: '总览' },
    ],
};

function registration(name: string) {
    return Response.json({ ...metadata, name, version: 1 });
}

test('并行探测合并刷新、隔离单点错误并保持稳定顺序和未变应用的身份', async (t) => {
    const sources = resolveSources([tasks, { name: 'paused', entry: desk.entry, enabled: false }, desk]);
    const calls: string[] = [];
    let response = new Response('<html>SPA</html>', { headers: { 'Content-Type': 'text/html' } });
    const discovery = createDiscovery(sources, async (url) => {
        calls.push(String(url));
        if (String(url).includes('/tasks/')) {
            return response.clone();
        }
        await Promise.resolve();
        return registration('desk');
    });
    t.after(discovery.stop);
    const pending = discovery.start();
    assert.equal(discovery.refresh(), pending);
    await pending;
    assert.deepEqual(calls, [desk.entry + '/prism.manifest.json', tasks.entry + '/prism.manifest.json']);
    assert.deepEqual(
        discovery.modules.value.map((item) => item.name),
        ['desk'],
    );
    const initial = discovery.modules.value;
    response = registration('wrong-name');
    await discovery.refresh();
    assert.equal(discovery.modules.value, initial);
    response = registration('tasks');
    await discovery.refresh();
    assert.deepEqual(
        discovery.modules.value.map((item) => item.name),
        ['desk', 'tasks'],
    );
    assert.equal(discovery.modules.value[0], initial[0]);
    const both = discovery.modules.value;
    await discovery.refresh();
    assert.equal(discovery.modules.value, both);
    response = new Response(null, { status: 503 });
    await discovery.refresh();
    assert.deepEqual(discovery.modules.value, initial);
});

test('超时后继续探测；停止服务后晚到的旧结果不能覆盖恢复后的清单', async () => {
    let attempt = 0;
    let finish: (response: Response) => void;
    const discovery = createDiscovery(
        resolveSources([desk]),
        (_, options) => {
            attempt++;
            if (attempt === 1) {
                return new Promise<Response>((_, reject) =>
                    options?.signal?.addEventListener('abort', () => reject(new Error('timeout'))),
                );
            }
            if (attempt === 2) {
                return new Promise<Response>((resolve) => {
                    finish = resolve;
                });
            }
            return Promise.resolve(registration('desk'));
        },
        20,
    );
    await discovery.refresh();
    assert.equal(discovery.isDiscovered.value, true);
    assert.equal(discovery.modules.value.length, 0);
    const pending = discovery.refresh();
    discovery.stop();
    await discovery.refresh();
    finish!(new Response(null, { status: 404 }));
    await pending;
    assert.equal(discovery.modules.value[0].name, 'desk');
    assert.equal(discovery.isDiscovering.value, false);
});

test('在线路由增量注册、离线注销、按原地址恢复；其他应用变化不触发重复导航', async () => {
    const [workbench, todo] = createRegistry([
        { ...desk, ...metadata, catalog },
        { ...tasks, ...metadata },
    ]).modules;
    const container = {};
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: homePage.path, name: homePage.key, component: {} },
            { path: '/:pathMatch(.*)*', component: container },
        ],
    });
    const registry = createRouteRegistry(router, container);
    const link = '/desk/about?q=a%26b&q=c#title';
    await router.push(link);
    await registry.sync([workbench]);
    const current = router.currentRoute.value;
    assert.equal(current.name, 'desk:about');
    assert.equal(current.meta.moduleName, 'desk');
    await registry.sync([workbench, todo]);
    assert.equal(router.currentRoute.value, current);
    assert.equal(router.hasRoute('tasks'), true);
    await registry.sync([]);
    assert.equal(router.hasRoute('desk:about'), false);
    assert.equal(router.currentRoute.value.meta.moduleName, undefined);
    assert.equal(router.currentRoute.value.fullPath, link);
    await registry.sync([workbench]);
    assert.equal(router.currentRoute.value.fullPath, link);
    assert.equal(router.currentRoute.value.name, 'desk:about');
    await router.push('/desk?focus=true#top');
    assert.equal(router.currentRoute.value.fullPath, '/desk/home?focus=true#top');
    await router.push('/?x=1#apps');
    const home = router.currentRoute.value;
    for (const visible of [[], [todo], [workbench, todo]]) {
        await registry.sync(visible);
        assert.equal(router.currentRoute.value, home);
        assert.equal(home.name, homePage.key);
        assert.equal(home.fullPath, '/?x=1#apps');
        assert.equal(resolveTarget(home, visible), undefined);
    }
    registry.dispose();
    assert.equal(router.hasRoute('desk:home'), false);
});

test('页面授权保留原始目录，缺少默认页时改用首个可见页；演示模块须显式授权', () => {
    const online = createRegistry([
        { ...desk, ...metadata, catalog },
        { ...tasks, ...metadata },
        { ...metadata, name: 'prism-library', basePath: '/library', entry: desk.entry, order: 30, catalog },
    ]).modules;
    const filter = createModuleAccess();
    assert.deepEqual(filter(online, []), []);
    const [allowed] = filter(online, ['desk:about']);
    assert.equal(allowed.path, '/desk/about');
    assert.equal(allowed.pages.length, 1);
    assert.equal(filter(online, ['desk:about', 'tasks'])[0], allowed);
    assert.equal(online[0].path, '/desk/home');
    assert.equal(online[0].pages.length, 2);
    assert.deepEqual(filter(online, ['desk:about', 'desk:home', 'tasks', 'prism-library:demo']), online);
    assert.equal(isDenied('/desk/home/', online, [allowed]), true);
    assert.equal(isDenied('/tasks', online, [allowed]), true);
    assert.equal(isDenied('/desk/home', [], []), false);
});

test('撤权立即阻止旧页面挂载与导航，移除路由和固定标签，保留深链供重新授权', async () => {
    const online = createRegistry([{ ...desk, ...metadata, catalog }]).modules;
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:pathMatch(.*)*', component: {} }],
    });
    const registry = createRouteRegistry(router, {});
    const link = '/desk/home?q=plan#today';
    await router.push(link);
    await registry.sync(online);
    let visible: ShellModule[] = online;
    const current = () => resolveTarget(router.currentRoute.value, visible);
    const bridge = createNavigation(router, online[0], () => current() === online[0]);
    const published: string[] = [];
    const stop = bridge.subscribe((path) => published.push(path));
    assert.equal(bridge.current(), link);
    visible = createModuleAccess()(online, ['desk:about']);
    assert.equal(current(), undefined);
    assert.equal(bridge.current(), undefined);
    await registry.sync(visible);
    assert.equal(router.hasRoute('desk:home'), false);
    assert.equal(router.currentRoute.value.fullPath, link);
    assert.equal(current(), undefined);
    const saved = JSON.stringify([{ key: 'desk:home', fullPath: link, pinned: true }]);
    assert.deepEqual(restoreTabs(saved, visible[0].pages), []);
    await router.push('/desk/about');
    assert.equal(current(), visible[0]);
    assert.deepEqual(published, []);
    const restricted = createNavigation(router, visible[0], () => current() === visible[0]);
    const attempts: string[] = [];
    router.beforeEach((to) => {
        attempts.push(to.fullPath);
    });
    restricted.navigate(link);
    bridge.navigate(link);
    await new Promise<void>((done) => setImmediate(done));
    assert.deepEqual(attempts, []);
    stop();
    registry.dispose();
});

test('恢复标签迁移旧组件地址，从在线清单取新标题并保留用户固定状态，丢弃失效地址', () => {
    const [library] = createRegistry([
        {
            ...metadata,
            name: 'prism-library',
            basePath: '/library',
            entry: desk.entry,
            catalog: {
                defaultId: 'icons',
                pages: [{ id: 'icons', title: '新图标库', path: 'icons' }, ...catalog.pages],
            },
        },
    ]).modules;
    const raw = JSON.stringify([
        { key: 'prism-workbench:icons', fullPath: '/workbench/icons?x=1#demo', pinned: true },
        { key: 'prism-library:about', fullPath: '/library/home', pinned: true },
        { key: 'prism-library:home', fullPath: '/library/home', pinned: false },
        { key: 'desk', fullPath: '/desk', pinned: false },
    ]);
    const tabs = restoreTabs(raw, library.pages);
    assert.deepEqual(
        tabs.map(({ fullPath, pinned }) => [fullPath, pinned]),
        [
            ['/library/icons?x=1#demo', true],
            ['/library/home', false],
        ],
    );
    assert.equal(tabs[0].title, '新图标库');
});
