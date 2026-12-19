import { defineStore } from '@prism/stores';
import { ref } from 'vue';

export const useAppStore = defineStore(
    'host.app',
    () => {
        const isDrawerOpen = ref(false);
        const isSearchOpen = ref(false);
        const isWorkspaceMaximized = ref(false);

        function $reset() {
            isDrawerOpen.value = false;
            isSearchOpen.value = false;
            isWorkspaceMaximized.value = false;
        }

        return { isDrawerOpen, isSearchOpen, isWorkspaceMaximized, $reset };
    },
    { resetOnAccountChange: true },
);
