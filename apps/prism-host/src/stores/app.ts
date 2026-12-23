import { defineStore } from '@prism/stores';
import { ref } from 'vue';

export const useAppStore = defineStore(
    'host.app',
    () => {
        const isDrawerOpen = ref(false);
        const isSearchOpen = ref(false);
        const isWorkspaceMaximized = ref(false);

        /** 账号切换时关闭抽屉和搜索框，并退出工作区最大化。 */
        function $reset() {
            isDrawerOpen.value = false;
            isSearchOpen.value = false;
            isWorkspaceMaximized.value = false;
        }

        return { isDrawerOpen, isSearchOpen, isWorkspaceMaximized, $reset };
    },
    { resetOnAccountChange: true },
);
