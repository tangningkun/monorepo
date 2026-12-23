import type { RouteLocationNormalized } from 'vue-router';
import { matchesPath, type ShellModule } from './registry';

/** 保留未变模块的引用，避免无关模块上线导致当前微应用卸载。 */
export function createModuleAccess() {
    const partial = new WeakMap<ShellModule, ShellModule>();
    return (online: readonly ShellModule[], permissions: readonly string[]) => {
        const granted = new Set(permissions);
        const visible: ShellModule[] = [];
        for (const module of online) {
            const libraryDemo = module.name === 'prism-library' && granted.has('prism-library:demo');
            const pages = module.pages.filter((page) => libraryDemo || granted.has(page.key));
            if (!pages.length) {
                continue;
            }
            if (pages.length === module.pages.length) {
                visible.push(module);
                continue;
            }
            const cached = partial.get(module);
            if (cached && cached.pages.length === pages.length && pages.every((page, i) => page === cached.pages[i])) {
                visible.push(cached);
                continue;
            }
            const path = pages.find((page) => page.path === module.path)?.path ?? pages[0].path;
            const filtered = { ...module, pages, path };
            partial.set(module, filtered);
            visible.push(filtered);
        }
        return visible;
    };
}

/** 未授权的公开页不能被目录的通配路由改写为默认页。离线地址保留原地重试。 */
export function isDenied(path: string, online: readonly ShellModule[], visible: readonly ShellModule[]) {
    const owner = online.find((item) => matchesPath(item.basePath, path));
    if (!owner) {
        return false;
    }
    const allowed = visible.find((item) => item.name === owner.name);
    const page = owner.pages.find((item) => item.path === path.replace(/\/$/, ''));
    return !allowed || (!!page && !allowed.pages.some((item) => item.key === page.key));
}

/** 从可见模块中定位路由所属模块；有目录时还须同时匹配页面键和路径，否则按挂载前缀匹配。 */
export function resolveTarget(
    route: Pick<RouteLocationNormalized, 'path' | 'name' | 'meta'>,
    visible: readonly ShellModule[],
) {
    return visible.find(
        (item) =>
            item.name === route.meta.moduleName &&
            (item.hasCatalog
                ? item.pages.some((page) => page.key === route.name && page.path === route.path)
                : matchesPath(item.basePath, route.path)),
    );
}
