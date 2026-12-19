import type { ModuleSource } from './registry';

/** 仅配置可信应用入口、挂载策略和展示顺序，不导入任何子应用源码。 */
export function manifest(env: Record<string, string>): ModuleSource[] {
    return [
        {
            name: 'prism-workbench',
            order: 10,
            entry: env.VITE_WORKBENCH_ENTRY || env.VITE_SUB_DEMO01_ENTRY || 'http://localhost:3101',
            basePath: '/workbench',
            legacyBasePath: '/app/mortal-sub-demo01',
            enabled: true,
        },
        {
            name: 'prism-analytics',
            order: 20,
            pinned: true,
            entry: env.VITE_ANALYTICS_ENTRY || env.VITE_SUB_DEMO02_ENTRY || 'http://localhost:3102',
            basePath: '/analytics',
            legacyBasePath: '/app/mortal-sub-demo02',
            enabled: true,
        },
        {
            name: 'prism-tasks',
            order: 30,
            entry: env.VITE_TASKS_ENTRY || env.VITE_SUB_DEMO03_ENTRY || 'http://localhost:3103',
            basePath: '/tasks',
            legacyBasePath: '/app/mortal-sub-demo03',
            enabled: true,
        },
        {
            name: 'prism-library',
            order: 40,
            entry: env.VITE_LIBRARY_ENTRY || 'http://localhost:3104',
            basePath: '/library',
            enabled: true,
        },
    ];
}
