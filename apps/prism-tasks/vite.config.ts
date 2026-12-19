import { defineConfig } from 'vite';
import { createViteConfig } from '@setting/vite';
import { tasks } from './src/catalog';

export default defineConfig((config) =>
    createViteConfig(config, {
        name: 'prism-tasks',
        title: '任务清单',
        titleEn: 'Tasks',
        description: '安排优先级和截止日，在看板跟踪任务进度。',
        descriptionEn: 'Set priorities and due dates and track progress on the board.',
        icon: 'tasks',
        catalog: tasks,
    }),
);
