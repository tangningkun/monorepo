import type { Component } from 'vue';
import type { RouteRecordSingleView, Router } from 'vue-router';
import type { ShellModule } from '../modules/registry';

/** 每个应用持有一组路由及其注销句柄。只替换变化的应用，避免干扰其他页面和浏览器历史。 */
export function createRouteRegistry(
    router: Router,
    container: Component,
    nativeViews: Record<string, NonNullable<RouteRecordSingleView['component']>> = {},
) {
    const registered = new Map<string, { module: ShellModule; remove: () => void }>();

    /** 注册模块的公开页或无目录时的通配路由，返回可移除整组路由的函数。 */
    function register(module: ShellModule) {
        const { name, basePath, path, pages } = module;
        const meta = { moduleName: name };
        if (!module.hasCatalog) {
            return router.addRoute({ path: `${basePath}/:pathMatch(.*)*`, name, component: container, meta });
        }
        return router.addRoute({
            path: basePath,
            name,
            meta,
            redirect: path,
            children: [
                ...pages.map((page) => {
                    const component = module.kind === 'host' ? nativeViews[page.key] : container;
                    if (!component) {
                        throw new Error(`Host 页面缺少视图：${page.key}`);
                    }
                    return { path: page.path, name: page.key, component };
                }),
                { path: ':pathMatch(.*)*', component: container },
            ],
        });
    }

    /** 按模块引用增删路由，默认在当前地址匹配结果变化时原地重新导航并返回导航 Promise。 */
    function sync(modules: readonly ShellModule[], rematch = true) {
        for (const [name, entry] of registered) {
            if (!modules.includes(entry.module)) {
                entry.remove();
                registered.delete(name);
            }
        }
        for (const module of modules) {
            if (!registered.has(module.name)) {
                registered.set(module.name, { module, remove: register(module) });
            }
        }
        // 退出时由会话统一跳转登录，不重复导航。
        if (!rematch) {
            return;
        }
        // addRoute/removeRoute 不会重新匹配当前 URL。保持离线深链，恢复后原地激活。
        const current = router.currentRoute.value;
        const resolved = router.resolve(current.fullPath);
        if (current.matched.at(-1) !== resolved.matched.at(-1)) {
            return router.replace(current.fullPath);
        }
    }

    /** 注销本注册表添加的全部路由并清空记录，不触发新的导航。 */
    function dispose() {
        for (const entry of registered.values()) {
            entry.remove();
        }
        registered.clear();
    }

    return { sync, dispose };
}
