import { defineConfig } from 'vite';
import { createViteConfig } from '@setting/vite';
import { analytics } from './src/catalog';

export default defineConfig((config) =>
    createViteConfig(config, {
        name: 'prism-analytics',
        title: '数据看板',
        titleEn: 'Analytics',
        description: '对比流量与成交趋势，查询并导出经营报表。',
        descriptionEn: 'Compare traffic and sales trends and export business reports.',
        icon: 'mdi:chart-areaspline',
        catalog: analytics,
    }),
);
