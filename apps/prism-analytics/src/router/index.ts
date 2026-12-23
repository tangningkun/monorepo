import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { analytics } from '../catalog';

/** 按公开页面 ID 延迟加载分析视图，卸载时由启动入口释放本次路由。 */
export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(
        context,
        analytics,
        {
            overview: () => import('@/pages/overview/index.vue'),
            reports: () => import('@/pages/reports/index.vue'),
        },
        createHistory,
    );
}
