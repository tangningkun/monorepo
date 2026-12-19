import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { examples, library } from '../catalog';

// 各示例共用详情页视图；页面 ID 而非视图类型决定标签、URL 和缓存边界。
const loadExample = () => import('@/examples/example-page.vue');
const exampleViews = Object.fromEntries(examples.map(({ id }) => [id, loadExample])) as Record<
    (typeof examples)[number]['id'],
    typeof loadExample
>;

export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(
        context,
        library,
        {
            controls: () => import('@/pages/controls.vue'),
            icons: () => import('@/pages/icons.vue'),
            ...exampleViews,
        },
        createHistory,
    );
}
