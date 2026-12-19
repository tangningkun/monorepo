import { defineStore } from '@prism/stores';
import { reactive } from 'vue';

export const useMicroAppStore = defineStore(
    'host.micro-apps',
    () => {
        const status = reactive(new Map<string, 'loading' | 'ready' | 'error'>());
        const pageRevisions = reactive(new Map<string, number>());

        function revisePage(path: string) {
            pageRevisions.set(path, (pageRevisions.get(path) ?? 0) + 1);
        }

        function $reset() {
            status.clear();
            pageRevisions.clear();
        }

        return { status, pageRevisions, revisePage, $reset };
    },
    { resetOnAccountChange: true },
);
