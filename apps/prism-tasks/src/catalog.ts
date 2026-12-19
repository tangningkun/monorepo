import type { PageCatalog } from '@prism/micro';

export const tasks = {
    defaultId: 'list',
    pages: [
        { id: 'list', path: 'list', title: '任务列表', titleEn: 'Task list', icon: 'tasks', order: 10 },
        { id: 'board', path: 'board', title: '任务看板', titleEn: 'Task board', icon: 'dashboard', order: 20 },
    ],
} as const satisfies PageCatalog;
