<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue';
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from '@prism/stores';
import { useI18n, useLocalizedTitle, PrismIcon, PrismModuleIcon } from '@prism/ui';
import { currentTarget, isDiscovered, pages } from '@/modules';
import type { ShellPage } from '@/modules/registry';
import { homePage } from '@/router/home';
import { closingTabs, nextTab, type CloseScope, type Tab } from '@/router/tabs';
import { session } from '@/session';
import { useAppStore } from '@/stores/app';
import { useMicroAppStore } from '@/stores/micro-app';
import { useTabsStore } from '@/stores/tabs';
import { invalidatePage } from '@/runtime/qiankun';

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
const menuTriggerRef = ref<InstanceType<typeof AButton>>();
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

/** 收起操作菜单，按页面键切换目标标签的固定状态。 */
function toggleTabPin(tab: Tab) {
    menuTargetTab.value = undefined;
    tabsStore.togglePin(tab.key);
}

/** 当前微应用加载失败时没有缓存可刷新，需重新加载原深链。其他标签仍只清理目标页缓存。 */
function reloadTab(tab: Tab) {
    menuTargetTab.value = undefined;
    const current = currentTarget(route);
    if (tab === activeTab.value && current?.kind === 'micro' && microApps.status.get(current.name) === 'error') {
        window.location.reload();
        return;
    }
    invalidatePage(tab.path, microApps);
    if (tab !== activeTab.value) {
        void router.push(tab.fullPath);
    }
}

/** 切换工作区最大化状态；指定非当前标签时同时发起导航，不等待跳转完成。 */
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
    const triggerRect = menuTriggerRef.value?.$el.getBoundingClientRect();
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

/** 通过键盘或窗口尺寸变化关闭标签菜单时恢复触发按钮焦点。 */
function dismissTabMenu() {
    menuTargetTab.value = undefined;
    menuTriggerRef.value?.$el.focus();
}

/** Escape 优先关闭标签菜单，菜单未打开时才退出工作区最大化。 */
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
    /** 点击或焦点移至菜单和触发器之外时收起菜单，不打断新目标的交互。 */
    function handleOutsideInteraction(event: Event) {
        const node = event.target as Node;
        if (!tabMenuRef.value?.contains(node) && !menuTriggerRef.value?.$el.contains(node)) {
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
    <nav class="tabbar flex items-center" :aria-label="t('tabs.label')" @keydown.esc.stop="handleTabEscape">
        <div ref="tabStripRef" class="tab-strip flex h-full flex-1 items-center overflow-x-auto">
            <div class="page-tab" :class="{ active: route.name === homePage.key }">
                <router-link :to="homePage.path" :title="getLocalizedTitle(homePage)">
                    <prism-module-icon :icon="homePage.icon" />{{ getLocalizedTitle(homePage) }}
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
                    <prism-module-icon :icon="tab.icon" />{{ getLocalizedTitle(tab) }}
                    <prism-icon v-if="tab.pinned" name="pin" size="xxs" />
                </router-link>
                <a-button
                    v-if="!tab.pinned"
                    type="text"
                    class="tab-close"
                    :aria-label="t('tabs.closeTab', { title: getLocalizedTitle(tab) })"
                    @click="closeTabs(tab)"
                >
                    <prism-icon name="close" size="xs" />
                </a-button>
            </div>
        </div>
        <a-button
            ref="menuTriggerRef"
            type="text"
            class="m-icon-button"
            :disabled="!activeTab"
            :title="t('tabs.actions')"
            :aria-label="t('tabs.actions')"
            :aria-expanded="!!menuTargetTab"
            @click="activeTab && toggleTabMenu(activeTab)"
        >
            <prism-icon name="grid" />
        </a-button>
        <a-button
            type="text"
            class="m-icon-button"
            :disabled="!activeTab"
            :title="reloadLabel"
            :aria-label="reloadLabel"
            @click="activeTab && reloadTab(activeTab)"
        >
            <prism-icon name="refresh" size="sm" />
        </a-button>
        <a-button
            type="text"
            class="m-icon-button"
            :title="maximizeLabel"
            :aria-label="maximizeLabel"
            @click="toggleMaximize()"
        >
            <prism-icon :name="isWorkspaceMaximized ? 'minimize' : 'maximize'" />
        </a-button>
        <div v-if="menuTargetTab" ref="tabMenuRef" class="tab-menu m-popover-panel">
            <a-button type="text" :disabled="menuTargetTab.pinned" @click="closeTabs(menuTargetTab)">
                <prism-icon name="close" />{{ t('common.close') }}
            </a-button>
            <a-button type="text" @click="toggleTabPin(menuTargetTab)">
                <prism-icon :name="menuTargetTab.pinned ? 'unpin' : 'pin'" />{{
                    menuTargetTab.pinned ? t('tabs.unpin') : t('tabs.pin')
                }}
            </a-button>
            <a-button type="text" @click="toggleMaximize(menuTargetTab)">
                <prism-icon :name="isWorkspaceMaximized ? 'minimize' : 'maximize'" />{{ maximizeLabel }}
            </a-button>
            <a-button type="text" @click="reloadTab(menuTargetTab)">
                <prism-icon name="refresh" />{{ reloadLabel }}
            </a-button>
            <a
                :href="menuTargetTab.fullPath"
                target="_blank"
                rel="noopener noreferrer"
                @click="menuTargetTab = undefined"
                ><prism-icon name="external" />{{ t('tabs.newWindow') }}</a
            >
            <hr />
            <a-button
                v-for="[scope, label] in closeScopes"
                :key="scope"
                type="text"
                :disabled="!closingTabs(tabs, menuTargetTab, scope).length"
                @click="closeTabs(menuTargetTab, scope)"
            >
                {{ label }}
            </a-button>
        </div>
    </nav>
</template>

<style scoped lang="scss">
.page-tab,
.page-tab a,
.tab-close,
.tab-menu :is(button, a) {
    display: flex;
    align-items: center;
}

.tabbar {
    height: var(--tabbar-height);
    background: var(--m-surface);
    border-bottom: 1px solid var(--m-line);
    padding-right: 4px;
    font-size: var(--m-font-sm);

    > .ant-btn {
        border-left: 1px solid var(--m-line);
        border-radius: 0;
    }
}

.tab-strip {
    overscroll-behavior-inline: contain;
    scrollbar-width: thin;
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
    padding: 0;
    color: inherit;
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

    :is(.ant-btn, a) {
        height: auto;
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
