import type { PageCatalog } from '@prism/micro';

/** 工作台独立维护路由；注册资源和本地 Vue Router 共用同一个数据源。 */
export const workbench = {
    defaultId: 'home',
    pages: [
        { id: 'home', path: 'home', title: '应用总览', titleEn: 'Overview', icon: 'home', order: 10 },
        { id: 'schedule', path: 'schedule', title: '日程中心', titleEn: 'Schedule', icon: 'calendar', order: 15 },
        { id: 'hello', path: 'hello', title: '消息调试', titleEn: 'Messages', icon: 'message', order: 20 },
        { id: 'about', path: 'about', title: '运行信息', titleEn: 'Runtime info', icon: 'info', order: 30 },
    ],
} as const satisfies PageCatalog;
