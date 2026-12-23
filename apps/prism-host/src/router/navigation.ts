import type { PageNavigation } from '@prism/micro';
import type { Router } from 'vue-router';
import type { ShellModule } from '../modules/registry';

/**
 * 为一个已登记模块创建导航桥，同模块跳转和浏览器前进、后退共享 afterEach 通知。
 * 仅接受此模块已公开的站内地址；跨模块导航仍通过 openModule 处理。
 */
export function createNavigation(router: Router, module: ShellModule, isActive: () => boolean): PageNavigation {
    /** 仅当模块处于激活状态且当前路由命中其公开页时，返回含查询串和锚点的完整地址。 */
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
        /** 仅从本模块公开页发起模块内跳转，默认新增历史记录，传入 replace 可替换当前记录。 */
        navigate(fullPath, replace = false) {
            if (!current() || !module.pages.some((page) => page.path === fullPath.split(/[?#]/, 1)[0])) {
                return;
            }
            void (replace ? router.replace(fullPath) : router.push(fullPath));
        },
        /** 仅通知已确认且仍属于当前模块的导航；卸载时须调用返回的函数移除钩子。 */
        subscribe(listener) {
            return router.afterEach((to, _, failure) => {
                if (!failure && current() === to.fullPath) {
                    listener(to.fullPath);
                }
            });
        },
    };
}
