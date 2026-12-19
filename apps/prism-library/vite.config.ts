import { defineConfig } from 'vite';
import { createViteConfig } from '@setting/vite';
import { library } from './src/catalog';

export default defineConfig((config) =>
    createViteConfig(config, {
        name: 'prism-library',
        title: '组件库',
        titleEn: 'UI Library',
        description: '体验基础控件、复制用法代码和查找图标。',
        descriptionEn: 'Try controls, copy Vue examples and find icons.',
        icon: 'mdi:layers-triple-outline',
        catalog: library,
    }),
);
