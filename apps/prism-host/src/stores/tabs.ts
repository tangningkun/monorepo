import { defineStore } from '@prism/stores';
import { ref } from 'vue';
import type { ShellPage } from '../modules/registry';
import { restoreTabs, tabsKey, visit, type Tab } from '../router/tabs';

export const useTabsStore = defineStore(
    'host.tabs',
    () => {
        const tabs = ref<Tab[]>([]);
        let catalog: readonly ShellPage[] | undefined;

        function serializeTabs() {
            return JSON.stringify(tabs.value.map(({ key, pinned, fullPath }) => ({ key, pinned, fullPath })));
        }

        function readSnapshot() {
            try {
                return sessionStorage.getItem(tabsKey);
            } catch (error) {
                console.warn('Unable to read workspace tabs', error);
                return null;
            }
        }

        function persistTabs() {
            // 探测完成前可以访问内置页面，但不能用临时标签覆盖已保存的工作区。
            if (!catalog) {
                return;
            }
            const snapshot = serializeTabs();
            try {
                sessionStorage.setItem(tabsKey, snapshot);
            } catch (error) {
                console.warn('Unable to save workspace tabs', error);
            }
        }

        function syncTabs(pages: readonly ShellPage[], isDiscovered: boolean, fullPath: string, page?: ShellPage) {
            const currentPage = page && pages.find(({ key, path }) => key === page.key && path === page.path);
            const isCatalogChanged = isDiscovered && catalog !== pages;
            if (isCatalogChanged) {
                const pending = catalog ? [] : tabs.value;
                tabs.value = restoreTabs(catalog ? serializeTabs() : readSnapshot(), pages);
                catalog = pages;
                for (const tab of pending) {
                    const allowed = pages.find(({ key, path }) => key === tab.key && path === tab.path);
                    if (allowed) {
                        visit(tabs.value, { ...allowed, pinned: tab.pinned }, tab.fullPath);
                    }
                }
            }
            if (currentPage) {
                visit(tabs.value, currentPage, fullPath);
            }
            if (currentPage || isCatalogChanged) {
                persistTabs();
            }
        }

        function togglePin(key: string) {
            const tab = tabs.value.find((item) => item.key === key);
            if (!tab) {
                return;
            }
            tab.pinned = !tab.pinned;
            tabs.value.sort((a, b) => Number(b.pinned) - Number(a.pinned));
            persistTabs();
        }

        function removeTabs(targets: readonly Tab[]) {
            const removed = tabs.value.filter((item) => !item.pinned && targets.includes(item));
            if (removed.length) {
                tabs.value = tabs.value.filter((item) => !removed.includes(item));
                persistTabs();
            }
            return removed;
        }

        function $reset() {
            catalog = undefined;
            tabs.value = [];
        }

        return { tabs, syncTabs, togglePin, removeTabs, $reset };
    },
    { resetOnAccountChange: true },
);
