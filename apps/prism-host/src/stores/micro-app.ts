import { defineStore } from '@prism/stores';
import { reactive } from 'vue';

export const useMicroAppStore = defineStore(
    'host.micro-apps',
    () => {
        const status = reactive(new Map<string, 'loading' | 'ready' | 'error'>());
        const pageRevisions = reactive(new Map<string, number>());

        /** 递增指定路径的页面版本号，使该页下次渲染时重建视图。 */
        function revisePage(path: string) {
            pageRevisions.set(path, (pageRevisions.get(path) ?? 0) + 1);
        }

        /** 账号切换时清空微应用加载状态和各页面的版本号。 */
        function $reset() {
            status.clear();
            pageRevisions.clear();
        }

        return { status, pageRevisions, revisePage, $reset };
    },
    { resetOnAccountChange: true },
);
