import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { tasks } from '../catalog';

/** 按公开页面 ID 延迟加载任务视图，卸载时由启动入口释放本次路由。 */
export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(
        context,
        tasks,
        {
            list: () => import('@/pages/list/index.vue'),
            board: () => import('@/pages/board/index.vue'),
        },
        createHistory,
    );
}
