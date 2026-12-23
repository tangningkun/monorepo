import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { workbench } from '../catalog';

/** 视图依赖只在工作台构建，清单增删页面时由类型检查提示缺失或多余的加载器。 */
export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(
        context,
        workbench,
        {
            home: () => import('@/pages/home/index.vue'),
            schedule: () => import('@/pages/schedule/index.vue'),
            hello: () => import('@/pages/hello/index.vue'),
            about: () => import('@/pages/about/index.vue'),
        },
        createHistory,
    );
}
