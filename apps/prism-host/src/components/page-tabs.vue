<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from '@prism/stores';
import { useI18n, useLocalizedTitle, SysUiIcon, SysUiModuleIcon } from '@prism/ui';
import { isDiscovered, pages } from '@/modules';
import type { ShellPage } from '@/modules/registry';
import { homePage } from '@/router/home';
import { closingTabs, nextTab, type CloseScope, type Tab } from '@/router/tabs';
import { session } from '@/session';
import { useAppStore } from '@/stores/app';
import { useMicroAppStore } from '@/stores/micro-app';
import { useTabsStore } from '@/stores/tabs';
import { invalidatePage } from '@/utils/qiankun';

const TAB_MENU_MARGIN_PX = 8;
const TAB_MENU_GAP_PX = 5;

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const props = defineProps<{ page?: ShellPage }>();
const router = useRouter();
const route = useRoute();
const { isWorkspaceMaximized } = storeToRefs(useAppStore());
const microApps = useMicroAppStore();
const tabsStore = useTabsStore();
const { tabs } = storeToRefs(tabsStore);
const activeTab = computed(() => tabs.value.find((tab) => tab.key === props.page?.key));
const tabStripRef = ref<HTMLElement>();
const tabMenuRef = ref<HTMLElement>();
const menuTriggerRef = ref<HTMLButtonElement>();
const menuTargetTab = ref<Tab>();
const maximizeLabel = computed(() => (isWorkspaceMaximized.value ? t('tabs.restore') : t('tabs.maximize')));
const reloadLabel = computed(() => t('tabs.reload'));
const closeScopes = computed(
    () =>
        [
            ['left', t('tabs.left')],
            ['right', t('tabs.right')],
            ['others', t('tabs.others')],
            ['all', t('tabs.all')],
        ] as const,
);

// 使用已确认的路由作为唯一事实来源，前进、后退和直接访问深链都要经过这里。
watch(
    [pages, isDiscovered, () => route.fullPath, () => props.page, () => session.snapshot.value?.user.id],
    ([available, ready, fullPath, page, userId]) => {
        menuTargetTab.value = undefined;
        if (userId) {
            tabsStore.syncTabs(available, ready, fullPath, page);
        }
    },
    { immediate: true },
);
watch(
    [tabStripRef, tabs, () => route.fullPath],
    () =>
        tabStripRef.value
            ?.querySelector('[aria-current="page"]')
            ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }),
    { deep: true, flush: 'post' },
);

/** 当前页被移除时先完成替代导航；守卫取消跳转时保留原标签和缓存。 */
async function closeTabs(tab: Tab, scope: CloseScope = 'current') {
    menuTargetTab.value = undefined;
    const tabsToClose = closingTabs(tabs.value, tab, scope);
    const currentTab = activeTab.value;
    if (currentTab && tabsToClose.includes(currentTab)) {
        const fallbackPath = nextTab(tabs.value, tabsToClose, currentTab.key)?.fullPath ?? homePage.path;
        if (await router.replace(fallbackPath)) {
            return;
        }
    }
    tabsStore.removeTabs(tabsToClose).forEach((item) => invalidatePage(item.path, microApps));
}

function toggleTabPin(tab: Tab) {
    menuTargetTab.value = undefined;
    tabsStore.togglePin(tab.key);
}

function reloadTab(tab: Tab) {
    menuTargetTab.value = undefined;
    invalidatePage(tab.path, microApps);
    if (tab !== activeTab.value) {
        void router.push(tab.fullPath);
    }
}

function toggleMaximize(tab?: Tab) {
    menuTargetTab.value = undefined;
    if (tab && tab !== activeTab.value) {
        void router.push(tab.fullPath);
    }
    isWorkspaceMaximized.value = !isWorkspaceMaximized.value;
}

/** 网格按钮和右键共用一个菜单，坐标限制在可视区域内，避免被滚动条裁切。 */
async function toggleTabMenu(tab: Tab, event?: MouseEvent) {
    if (!event && menuTargetTab.value) {
        menuTargetTab.value = undefined;
        return;
    }
    menuTargetTab.value = tab;
    await nextTick();
    const panel = tabMenuRef.value;
    const triggerRect = menuTriggerRef.value?.getBoundingClientRect();
    if (!panel || !triggerRect) {
        return;
    }
    const menuLeft = event?.clientX ?? triggerRect.right - panel.offsetWidth;
    const menuTop = event?.clientY ?? triggerRect.bottom + TAB_MENU_GAP_PX;
    const maxLeft = document.documentElement.clientWidth - panel.offsetWidth - TAB_MENU_MARGIN_PX;
    const maxTop = window.innerHeight - panel.offsetHeight - TAB_MENU_MARGIN_PX;
    panel.style.left = `${Math.max(TAB_MENU_MARGIN_PX, Math.min(menuLeft, maxLeft))}px`;
    panel.style.top = `${Math.max(TAB_MENU_MARGIN_PX, Math.min(menuTop, maxTop))}px`;
    panel.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
}

function dismissTabMenu() {
    menuTargetTab.value = undefined;
    menuTriggerRef.value?.focus();
}

function handleTabEscape() {
    if (menuTargetTab.value) {
        dismissTabMenu();
    } else if (isWorkspaceMaximized.value) {
        toggleMaximize();
    }
}

watch(menuTargetTab, (tab, _, onCleanup) => {
    if (!tab) {
        return;
    }
    function handleOutsideInteraction(event: Event) {
        const node = event.target as Node;
        if (!tabMenuRef.value?.contains(node) && !menuTriggerRef.value?.contains(node)) {
            menuTargetTab.value = undefined;
        }
    }
    document.addEventListener('pointerdown', handleOutsideInteraction);
    document.addEventListener('focusin', handleOutsideInteraction);
    window.addEventListener('resize', dismissTabMenu);
    onCleanup(() => {
        document.removeEventListener('pointerdown', handleOutsideInteraction);
        document.removeEventListener('focusin', handleOutsideInteraction);
        window.removeEventListener('resize', dismissTabMenu);
    });
});
</script>

<template>
    <nav class="tabbar" :aria-label="t('tabs.label')" @keydown.esc.stop="handleTabEscape">
        <div ref="tabStripRef" class="tab-strip">
            <div class="page-tab" :class="{ active: route.name === homePage.key }">
                <router-link :to="homePage.path" :title="getLocalizedTitle(homePage)">
                    <sys-ui-module-icon :icon="homePage.icon" />{{ getLocalizedTitle(homePage) }}
                </router-link>
            </div>
            <div
                v-for="tab in tabs"
                :key="tab.key"
                class="page-tab"
                :class="{ active: tab === activeTab }"
                @contextmenu.prevent="toggleTabMenu(tab, $event)"
                @mousedown.middle.prevent
                @auxclick.middle.prevent="closeTabs(tab)"
            >
                <router-link
                    :to="tab.fullPath"
                    :aria-current="tab === activeTab ? 'page' : undefined"
                    :title="getLocalizedTitle(tab)"
                >
                    <sys-ui-module-icon :icon="tab.icon" />{{ getLocalizedTitle(tab) }}
                    <sys-ui-icon v-if="tab.pinned" name="pin" size="xxs" />
                </router-link>
                <button
                    v-if="!tab.pinned"
                    type="button"
                    class="tab-close"
                    :aria-label="t('tabs.closeTab', { title: getLocalizedTitle(tab) })"
                    @click="closeTabs(tab)"
                >
                    <sys-ui-icon name="close" size="xs" />
                </button>
            </div>
        </div>
        <button
            ref="menuTriggerRef"
            type="button"
            class="m-icon-button"
            :disabled="!activeTab"
            :title="t('tabs.actions')"
            :aria-label="t('tabs.actions')"
            :aria-expanded="!!menuTargetTab"
            @click="activeTab && toggleTabMenu(activeTab)"
        >
            <sys-ui-icon name="grid" />
        </button>
        <button
            type="button"
            class="m-icon-button"
            :disabled="!activeTab"
            :title="reloadLabel"
            :aria-label="reloadLabel"
            @click="activeTab && reloadTab(activeTab)"
        >
            <sys-ui-icon name="refresh" size="sm" />
        </button>
        <button
            type="button"
            class="m-icon-button"
            :title="maximizeLabel"
            :aria-label="maximizeLabel"
            @click="toggleMaximize()"
        >
            <sys-ui-icon :name="isWorkspaceMaximized ? 'minimize' : 'maximize'" />
        </button>
        <div v-if="menuTargetTab" ref="tabMenuRef" class="tab-menu m-popover-panel">
            <button type="button" :disabled="menuTargetTab.pinned" @click="closeTabs(menuTargetTab)">
                <sys-ui-icon name="close" />{{ t('common.close') }}
            </button>
            <button type="button" @click="toggleTabPin(menuTargetTab)">
                <sys-ui-icon :name="menuTargetTab.pinned ? 'unpin' : 'pin'" />{{
                    menuTargetTab.pinned ? t('tabs.unpin') : t('tabs.pin')
                }}
            </button>
            <button type="button" @click="toggleMaximize(menuTargetTab)">
                <sys-ui-icon :name="isWorkspaceMaximized ? 'minimize' : 'maximize'" />{{ maximizeLabel }}
            </button>
            <button type="button" @click="reloadTab(menuTargetTab)">
                <sys-ui-icon name="refresh" />{{ reloadLabel }}
            </button>
            <a
                :href="menuTargetTab.fullPath"
                target="_blank"
                rel="noopener noreferrer"
                @click="menuTargetTab = undefined"
                ><sys-ui-icon name="external" />{{ t('tabs.newWindow') }}</a
            >
            <hr />
            <button
                v-for="[scope, label] in closeScopes"
                :key="scope"
                type="button"
                :disabled="!closingTabs(tabs, menuTargetTab, scope).length"
                @click="closeTabs(menuTargetTab, scope)"
            >
                {{ label }}
            </button>
        </div>
    </nav>
</template>

<style scoped lang="scss">
.tabbar,
.tab-strip,
.page-tab,
.page-tab a,
.tab-close,
.tab-menu :is(button, a) {
    display: flex;
    align-items: center;
}

.tabbar {
    height: 40px;
    background: var(--m-surface);
    border-bottom: 1px solid var(--m-line);
    padding-right: 4px;
    font-size: var(--m-font-sm);

    > button {
        border-left: 1px solid var(--m-line);
        border-radius: 0;
    }
}

.tab-strip {
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    scrollbar-width: thin;
    flex: 1;
    height: 100%;
}

.page-tab {
    flex: none;
    height: 100%;
    gap: 6px;
    padding: 0 10px 0 14px;
    border-right: 1px solid var(--m-line);
    color: var(--m-secondary);

    &:hover {
        background: var(--m-hover);
    }

    &.active {
        background: var(--m-soft);
        color: var(--m-primary);
        box-shadow: inset 0 -2px var(--m-primary);
    }

    a {
        gap: 7px;
        height: 100%;
        color: inherit;
    }

    :deep(.m-icon:first-child) {
        width: 16px;
        height: 16px;
    }
}

.tab-close {
    justify-content: center;
    width: 19px;
    height: 19px;
    border-radius: 50%;

    &:hover {
        color: var(--m-negative);
        background: var(--m-surface);
    }
}

.tab-menu {
    position: fixed;
    inset: auto;
    min-width: 184px;
    max-width: calc(100vw - 16px);
    max-height: calc(100dvh - 16px);
    overflow: auto;
    padding: 6px;

    :is(button, a) {
        gap: 10px;
        width: 100%;
        color: var(--m-secondary);
        padding: 7px 12px;
        border-radius: var(--m-radius-sm);

        &:hover:not(:disabled) {
            color: var(--m-primary);
            background: var(--m-hover);
        }
    }

    hr {
        border: 0;
        border-top: 1px solid var(--m-line);
    }
}
</style>
