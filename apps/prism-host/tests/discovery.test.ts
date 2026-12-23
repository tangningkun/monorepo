import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPageRouter } from '@prism/micro/router';
import { createModuleAccess, isDenied, resolveTarget } from '../src/modules/access';
import { createDiscovery } from '../src/modules/discovery';
import { createNavigation } from '../src/router/navigation';
import { homePage } from '../src/router/home';
import { createRegistry, resolveSources, type ShellModule } from '../src/modules/registry';
import { createRouteRegistry } from '../src/router/registration';
import { restoreTabs } from '../src/router/tabs';
import { createMountScope } from '../src/runtime/mount-scope';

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

/** 为每次发现请求创建可单独消费的应用注册响应。 */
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
    assert.equal(discovery.reports.value.get('tasks')?.state, 'mime');
    response = registration('wrong-name');
    await discovery.refresh();
    assert.equal(discovery.modules.value, initial);
    assert.equal(discovery.reports.value.get('tasks')?.state, 'protocol');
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
    assert.equal(discovery.reports.value.get('tasks')?.state, 'http');
    assert.equal(discovery.reports.value.get('tasks')?.httpStatus, 503);
});

test('诊断区分网络、响应体、协议和目录故障；恢复后只保留最新状态和测量值', async () => {
    const responses = [
        new Response('{', { headers: { 'Content-Type': 'application/json' } }),
        Response.json({ name: desk.name, version: 8 }),
        Response.json({ ...metadata, name: desk.name, version: 1, catalog: { ...catalog, defaultId: 'missing' } }),
        registration(desk.name),
    ];
    let failed = true;
    const discovery = createDiscovery(resolveSources([desk]), async () => {
        if (failed) {
            failed = false;
            throw new Error('私有错误详情');
        }
        return responses.shift()!;
    });
    for (const [state, version] of [
        ['network', undefined],
        ['json', undefined],
        ['protocol', 8],
        ['registration', 1],
        ['online', 1],
    ]) {
        await discovery.refresh();
        const report = discovery.reports.value.get(desk.name)!;
        assert.equal(report.state, state);
        assert.equal(report.version, version);
        assert.ok(Number.isFinite(report.elapsedMs) && report.elapsedMs >= 0);
        assert.equal(discovery.modules.value.length, state === 'online' ? 1 : 0);
        assert.doesNotMatch(JSON.stringify(report), /私有错误详情|missing|工作台/);
    }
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

test('请求和读响应体连续忽略取消时，按时发布健康来源，允许重启且丢弃迟到结果', { timeout: 2000 }, async (t) => {
    const releases: (() => void)[] = [];
    let attempt = 0;
    const discovery = createDiscovery(
        resolveSources([desk, tasks]),
        async (url) => {
            if (String(url).includes('/desk/')) {
                return registration('desk');
            }
            const round = ++attempt;
            if (round === 1 || round === 3) {
                await new Promise<void>((resolve) => releases.push(resolve));
            }
            const response = registration('tasks');
            if (round === 2) {
                response.json = async () => {
                    await new Promise<void>((resolve) => releases.push(resolve));
                    return { ...metadata, name: 'tasks', version: 1 };
                };
            }
            return response;
        },
        30,
    );
    t.after(discovery.stop);
    await discovery.start();
    const healthy = discovery.modules.value;
    assert.deepEqual(
        healthy.map((item) => item.name),
        ['desk'],
    );
    await discovery.refresh();
    assert.equal(discovery.modules.value, healthy);
    assert.equal(discovery.reports.value.get('desk')?.state, 'online');
    assert.equal(discovery.reports.value.get('tasks')?.state, 'timeout');
    assert.equal(discovery.isDiscovering.value, false);
    const stopped = discovery.refresh();
    discovery.stop();
    await stopped;
    await discovery.start();
    const recovered = discovery.modules.value;
    assert.equal(recovered[0], healthy[0]);
    assert.equal(recovered[1].name, 'tasks');
    assert.equal(releases.length, 3);
    releases.forEach((release) => release());
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(discovery.modules.value, recovered);
    assert.equal(discovery.reports.value.get('tasks')?.state, 'online');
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

test('非根宿主独占同页查询和片段的历史，子路由重复销毁只退订一次', { timeout: 3000 }, async (t) => {
    const [module] = createRegistry([{ ...desk, ...metadata, basePath: '/apps/desk', catalog }]).modules;
    const history = createMemoryHistory('/intranet/');
    const router = createRouter({ history, routes: [] });
    const registry = createRouteRegistry(router, {});
    await registry.sync([module], false);
    const first = '/apps/desk/about?tab=debug#info';
    const next = '/apps/desk/about?tag=a&tag=b#details';
    const replacement = '/apps/desk/about?tag=c#details';
    await router.push(first);
    const bridge = createNavigation(router, module, () => true);
    const notified: string[] = [];
    let releases = 0;
    /** 用内存视图跑真正的导航守卫，不加载应用组件。 */
    const view = async () => ({ default: {} });
    /** 只提供本测试需要的宿主导航。 */
    const noop = () => {};
    const child = createPageRouter(
        {
            basePath: module.basePath,
            host: {
                modules: [],
                openModule: noop,
                notify: noop,
                navigation: {
                    ...bridge,
                    /** 跟踪真实宿主钩子的通知和释放次数。 */
                    subscribe(listener) {
                        const stop = bridge.subscribe((path) => {
                            notified.push(path);
                            listener(path);
                        });
                        return () => {
                            releases++;
                            stop();
                        };
                    },
                },
            },
        },
        catalog,
        { about: view, home: view },
    );
    t.after(() => {
        child.dispose();
        registry.dispose();
        history.destroy();
    });
    assert.equal(child.options.history.location, first);
    await child.replace(child.options.history.location);
    assert.equal(child.currentRoute.value.name, 'about');

    /** 在触发宿主导航前监听子路由确认，避免依赖固定延迟。 */
    function confirmed(path: string) {
        return new Promise<void>((resolve) => {
            const off = child.afterEach((to, _, failure) => {
                if (!failure && to.fullPath === path) {
                    off();
                    resolve();
                }
            });
        });
    }
    const requested = confirmed(next);
    await child.push(next);
    await requested;
    assert.equal(router.currentRoute.value.fullPath, next);
    assert.equal(history.createHref(history.location), `/intranet${next}`);
    assert.deepEqual(child.currentRoute.value.query, { tag: ['a', 'b'] });
    assert.equal(child.currentRoute.value.hash, '#details');
    const replaced = confirmed(replacement);
    bridge.navigate(replacement, true);
    await replaced;
    const back = confirmed(first);
    router.back();
    await back;
    const forward = confirmed(replacement);
    router.forward();
    await forward;
    assert.deepEqual(notified, [next, replacement, first, replacement]);

    child.dispose();
    child.dispose();
    await router.push('/apps/desk/home');
    assert.equal(releases, 1);
    assert.equal(child.currentRoute.value.fullPath, replacement);
    assert.deepEqual(notified, [next, replacement, first, replacement]);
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
    /** 每次导航都按当前可见目录解析目标，模拟运行中撤销访问权限。 */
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

test('挂载失效时释放遗留订阅，取消在途请求并屏蔽忽略取消的迟到错误', async () => {
    const scope = createMountScope();
    const session = new AbortController();
    const events: string[] = [];
    const stop = scope.subscribe(() => () => events.push('manual'));
    scope.subscribe(() => () => events.push('automatic'));
    stop();
    const pending = scope.run(async (signal) => {
        signal.addEventListener('abort', () => events.push('cancelled'));
        await Promise.resolve();
        throw { kind: 'unauthorized' };
    }, session.signal);
    const late = scope.run(async () => 'old', session.signal);
    scope.dispose();
    stop();
    scope.dispose();
    scope.subscribe(() => assert.fail('已卸载实例不得再登记订阅'));
    await assert.rejects(pending, { kind: 'aborted' });
    await assert.rejects(late, { kind: 'aborted' });
    assert.deepEqual(events.sort(), ['automatic', 'cancelled', 'manual']);
    assert.equal(session.signal.aborted, false);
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
