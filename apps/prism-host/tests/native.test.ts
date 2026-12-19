import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory, createRouter } from 'vue-router';
import { archIdentityPermission, createArchSessionApi } from '@prism/api';
import { createClient } from '@prism/request';
import { createModuleAccess, isDenied, resolveTarget } from '../src/modules/access';
import { createDiscovery } from '../src/modules/discovery';
import { manifest } from '../src/modules/manifest';
import { nativeModules } from '../src/modules/native';
import { resolveSources } from '../src/modules/registry';
import { indexModule, resolvePageKeys } from '../src/modules/search';
import { returnPath } from '../src/router/auth';
import { createRouteRegistry } from '../src/router/registration';
import { restoreTabs } from '../src/router/tabs';

test('Arch 原生用户页不依赖发现或远程入口，沿用登录深链、收藏和标签标识', async (t) => {
    const builtIn = nativeModules('arch');
    const sources = resolveSources(manifest({ VITE_SESSION_MODE: 'arch' }));
    const requests: string[] = [];
    const discovery = createDiscovery(sources, async (url) => {
        requests.push(String(url));
        return new Response(null, { status: 503 });
    });
    t.after(discovery.stop);
    assert.deepEqual(nativeModules('mock'), []);
    assert.deepEqual(nativeModules('http'), []);
    const response = { user: { id: 'admin', displayName: 'Admin' }, roles: [], permissions: [archIdentityPermission] };
    const api = createArchSessionApi(
        createClient({ baseURL: 'https://host.example.test', transport: async () => Response.json(response) }),
    );
    const view = await api.current(new AbortController().signal);
    const visible = createModuleAccess()(builtIn, view!.permissions);
    const [system] = visible;
    assert.equal(system.kind, 'host');
    assert.equal('entry' in system, false);
    assert.equal(
        sources.some((item) => item.name === system.name || item.basePath === system.basePath),
        false,
    );

    const fallback = {};
    const usersView = {};
    const router = createRouter({
        history: createMemoryHistory(),
        sensitive: true,
        routes: [{ path: '/:pathMatch(.*)*', component: fallback }],
    });
    const registry = createRouteRegistry(router, fallback, { 'prism-system:users': usersView });
    t.after(registry.dispose);
    const link = '/system/users?from=login&from=bookmark#editor';
    assert.equal(returnPath(link, [...sources, ...builtIn]), link);
    await router.push(link);
    await registry.sync(visible);
    assert.equal(discovery.isDiscovered.value, false);
    assert.equal(router.currentRoute.value.fullPath, link);
    assert.equal(router.currentRoute.value.matched.at(-1)?.components?.default, usersView);
    assert.equal(resolveTarget(router.currentRoute.value, visible), system);
    const key = 'prism-system:users';
    assert.equal(resolvePageKeys(visible.flatMap(indexModule), [key])[0].page.path, '/system/users');
    assert.equal(restoreTabs(JSON.stringify([{ key, fullPath: link, pinned: true }]), system.pages)[0].fullPath, link);
    await discovery.start();
    assert.deepEqual(discovery.modules.value, []);
    assert.equal(requests.length, 4);
    assert.equal(
        requests.some((url) => url.includes(':3105/')),
        false,
    );
    assert.equal(resolveTarget(router.currentRoute.value, visible), system);
    await router.push('/system?from=menu#top');
    assert.equal(router.currentRoute.value.fullPath, '/system/users?from=menu#top');
});

test('原生用户页撤权后移除路由和旧缓存入口，重新授权仍可原址恢复', async (t) => {
    const builtIn = nativeModules('arch');
    const filter = createModuleAccess();
    const allowed = filter(builtIn, ['prism-system:users']);
    const denied = filter(builtIn, []);
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:pathMatch(.*)*', component: {} }],
    });
    const registry = createRouteRegistry(router, {}, { 'prism-system:users': {} });
    t.after(registry.dispose);
    await router.push('/system/users?from=permissions#editor');
    await registry.sync(allowed);
    assert.equal(resolveTarget(router.currentRoute.value, allowed), builtIn[0]);
    assert.equal(isDenied('/system/users', builtIn, denied), true);
    assert.equal(resolveTarget(router.currentRoute.value, denied), undefined);
    await registry.sync(denied);
    assert.equal(router.hasRoute('prism-system:users'), false);
    assert.equal(router.currentRoute.value.matched.at(-1)?.meta.moduleName, undefined);
    assert.deepEqual(resolvePageKeys(denied.flatMap(indexModule), ['prism-system:users']), []);
    assert.deepEqual(restoreTabs('[{"key":"prism-system:users","fullPath":"/system/users","pinned":true}]', []), []);
    await registry.sync(allowed);
    assert.equal(router.currentRoute.value.name, 'prism-system:users');
    assert.equal(router.currentRoute.value.fullPath, '/system/users?from=permissions#editor');
    const missingViewRegistry = createRouteRegistry(router, {});
    assert.throws(() => missingViewRegistry.sync(allowed), /Host 页面缺少视图/);
});
