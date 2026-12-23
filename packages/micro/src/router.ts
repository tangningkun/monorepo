import type { Component } from 'vue';
import { createMemoryHistory, createRouter, createWebHistory } from 'vue-router';
import type { MicroContext, PageCatalog } from './index';

type ViewLoader = () => Promise<{ default: Component }>;

/**
 * 为一次微应用挂载创建页面路由。独立模式按部署目录生成链接；旧宿主仍使用同根 Web History。
 * @param context 本次挂载上下文，含可选的宿主导航桥。
 * @param catalog 子应用的公开路由清单，构建时另行发布为注册资源。
 * @param views 按页面 ID 提供的本地视图加载器，不随清单发送给宿主。
 * @param createHistory 独立或兼容模式的历史工厂，可在无浏览器环境替换。
 * @returns 含 dispose 的路由实例，应用卸载时须释放订阅和历史监听。
 */
export function createPageRouter<C extends PageCatalog>(
    { basePath, host }: MicroContext,
    catalog: C,
    views: Record<C['pages'][number]['id'], ViewLoader>,
    createHistory = createWebHistory,
) {
    const navigation = host?.navigation?.version === 1 ? host.navigation : undefined;
    const history = navigation ? createMemoryHistory() : createHistory(host ? '/' : basePath);
    const initial = navigation?.current();
    if (initial) {
        // 在 app.use(router) 首次解析之前写入深链，避免短暂渲染默认页。
        history.replace(initial);
    }
    const redirect = { name: catalog.defaultId };
    const router = createRouter({
        history,
        routes: [
            {
                path: host ? basePath : '/',
                children: [
                    { path: '', redirect },
                    ...catalog.pages.map(({ path, id }) => ({
                        path,
                        name: id,
                        component: views[id as C['pages'][number]['id']],
                    })),
                    { path: ':pathMatch(.*)*', redirect },
                ],
            },
        ],
    });
    const unsubscribe = navigation?.subscribe((fullPath) => void router.replace(fullPath));
    if (navigation) {
        // 子视图的 RouterLink 只向宿主提出请求。已确认的地址直接放行，不回推第二条历史。
        router.beforeEach((to) => {
            if (to.fullPath !== navigation.current()) {
                navigation.navigate(to.fullPath);
                return false;
            }
        });
    }
    let disposed = false;
    return Object.assign(router, {
        /** 只释放一次宿主导航订阅和本次挂载的历史监听。 */
        dispose() {
            if (disposed) {
                return;
            }
            disposed = true;
            try {
                unsubscribe?.();
            } finally {
                history.destroy();
            }
        },
    });
}
