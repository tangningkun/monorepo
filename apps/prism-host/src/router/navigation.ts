import type { PageNavigation } from '@prism/micro';
import type { Router } from 'vue-router';
import type { ShellModule } from '../modules/registry';

/**
 * 为一个已登记模块创建导航桥，同模块跳转和浏览器前进、后退共享 afterEach 通知。
 * 仅接受此模块已公开的站内地址；跨模块导航仍通过 openModule 处理。
 */
export function createNavigation(router: Router, module: ShellModule, isActive: () => boolean): PageNavigation {
    function current() {
        const route = router.currentRoute.value;
        return isActive() &&
            route.meta.moduleName === module.name &&
            module.pages.some((page) => page.path === route.path)
            ? route.fullPath
            : undefined;
    }
    return {
        version: 1,
        current,
        navigate(fullPath, replace = false) {
            if (!current() || !module.pages.some((page) => page.path === fullPath.split(/[?#]/, 1)[0])) {
                return;
            }
            void (replace ? router.replace(fullPath) : router.push(fullPath));
        },
        subscribe(listener) {
            return router.afterEach((to, _, failure) => {
                if (!failure && current() === to.fullPath) {
                    listener(to.fullPath);
                }
            });
        },
    };
}
