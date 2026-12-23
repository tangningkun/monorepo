import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { examples, library } from '../catalog';

/** 各示例共用详情页视图；页面 ID 而非视图类型决定标签、URL 和缓存边界。 */
const loadExample = () => import('@/pages/example/index.vue');
const exampleViews = Object.fromEntries(examples.map(({ id }) => [id, loadExample])) as Record<
    (typeof examples)[number]['id'],
    typeof loadExample
>;

/** 以当前部署基址或宿主导航桥注册组件库页面，卸载时由入口释放路由。 */
export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(
        context,
        library,
        {
            controls: () => import('@/pages/controls/index.vue'),
            icons: () => import('@/pages/icons/index.vue'),
            ['template-crud']: () => import('@/pages/template-crud/index.vue'),
            ['template-query']: () => import('@/pages/template-query/index.vue'),
            ['template-tree-grid']: () => import('@/pages/template-tree-grid/index.vue'),
            ['template-master-detail']: () => import('@/pages/template-master-detail/index.vue'),
            ['template-wizard']: () => import('@/pages/template-wizard/index.vue'),
            ['template-history']: () => import('@/pages/template-history/index.vue'),
            ['template-permissions']: () => import('@/pages/template-permissions/index.vue'),
            ['template-dashboard']: () => import('@/pages/template-dashboard/index.vue'),
            ...exampleViews,
        },
        createHistory,
    );
}
