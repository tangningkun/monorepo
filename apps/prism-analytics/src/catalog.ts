import type { PageCatalog } from '@prism/micro';

export const analytics = {
    defaultId: 'overview',
    pages: [
        {
            id: 'overview',
            path: 'overview',
            title: '趋势分析',
            titleEn: 'Trends',
            icon: 'mdi:chart-areaspline',
            order: 10,
        },
        {
            id: 'reports',
            path: 'reports',
            title: '经营报表',
            titleEn: 'Business reports',
            icon: 'mdi:file-chart-outline',
            order: 20,
        },
    ],
} as const satisfies PageCatalog;
