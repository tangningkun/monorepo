import { defineConfig } from 'vite';
import { createViteConfig } from '@setting/vite';

import { workbench } from './src/catalog';

export default defineConfig((config) =>
    createViteConfig(config, {
        name: 'prism-workbench',
        title: '工作台',
        titleEn: 'Workbench',
        description: '查看今日指标、访问趋势和日程安排。',
        descriptionEn: 'View today’s metrics, traffic and schedule.',
        icon: 'dashboard',
        catalog: workbench,
    }),
);
