import { defineStore } from '@prism/stores';
import { ref } from 'vue';
import type { ShellPage } from '../modules/registry';
import { restoreTabs, tabsKey, visit, type Tab } from '../router/tabs';

export const useTabsStore = defineStore(
    'host.tabs',
    () => {
        const tabs = ref<Tab[]>([]);
        let catalog: readonly ShellPage[] | undefined;

        /** 按标签顺序仅序列化页面键、固定状态和完整地址，展示信息由目录提供。 */
        function serializeTabs() {
            return JSON.stringify(tabs.value.map(({ key, pinned, fullPath }) => ({ key, pinned, fullPath })));
        }

        /** 读取当前浏览器标签页的工作区快照，未保存或存储不可用时返回 null。 */
        function readSnapshot() {
            try {
                return sessionStorage.getItem(tabsKey);
            } catch (error) {
                console.warn('Unable to read workspace tabs', error);
                return null;
            }
        }

        /** 首次探测完成后才保存标签快照，避免内置页的临时标签覆盖原工作区。 */
        function persistTabs() {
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

        /** 按可见目录校准标签并记录当前访问；首次探测完成时合并已保存的快照和临时标签。 */
        function syncTabs(pages: readonly ShellPage[], isDiscovered: boolean, fullPath: string, page?: ShellPage) {
            /** 页面键与路径均匹配时才认定标签仍属于当前可见目录。 */
            const findPage = (tab: ShellPage) => pages.find(({ key, path }) => key === tab.key && path === tab.path);
            const currentPage = page && findPage(page);
            const isCatalogChanged = isDiscovered && catalog !== pages;
            if (isCatalogChanged) {
                const pending = catalog ? [] : tabs.value;
                tabs.value = restoreTabs(catalog ? serializeTabs() : readSnapshot(), pages);
                catalog = pages;
                for (const tab of pending) {
                    const allowed = findPage(tab);
                    if (allowed) {
                        visit(tabs.value, { ...allowed, pinned: tab.pinned }, tab.fullPath);
                    }
                }
            } else if (!isDiscovered && tabs.value.some((tab) => !findPage(tab))) {
                tabs.value = tabs.value.filter(findPage);
            }
            if (currentPage) {
                visit(tabs.value, currentPage, fullPath);
            }
            if (currentPage || isCatalogChanged) {
                persistTabs();
            }
        }

        /** 按页面键切换固定状态，将固定标签排在前面并尝试保存新顺序。 */
        function togglePin(key: string) {
            const tab = tabs.value.find((item) => item.key === key);
            if (!tab) {
                return;
            }
            tab.pinned = !tab.pinned;
            tabs.value.sort((a, b) => Number(b.pinned) - Number(a.pinned));
            persistTabs();
        }

        /** 按对象引用移除未固定的目标标签，返回实际移除项供调用方清理页面缓存。 */
        function removeTabs(targets: readonly Tab[]) {
            const removed = tabs.value.filter((item) => !item.pinned && targets.includes(item));
            if (removed.length) {
                tabs.value = tabs.value.filter((item) => !removed.includes(item));
                persistTabs();
            }
            return removed;
        }

        /** 清空内存中的标签和目录引用，下次同步时按新账号重新读取快照。 */
        function $reset() {
            catalog = undefined;
            tabs.value = [];
        }

        return { tabs, syncTabs, togglePin, removeTabs, $reset };
    },
    { resetOnAccountChange: true },
);
