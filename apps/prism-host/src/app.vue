<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch, watchEffect } from 'vue';
import { useRoute } from 'vue-router';
import { storeToRefs } from '@prism/stores';
import { useI18n, useLocalizedTitle, SysUiBrandMark, SysUiModuleIcon, SysUiIcon } from '@prism/ui';
import { currentTarget } from '@/modules';
import { homePage, recordPageVisit } from '@/router/home';
import { session } from '@/session';
import { useAppStore } from '@/stores/app';
import { useMicroAppStore } from '@/stores/micro-app';
import { useNotificationStore } from '@/stores/notifications';
import { usePreferencesStore } from '@/stores/preferences';
import { screenLockKey } from './components/screenLock';
import PageSearch from './components/page-search.vue';
import PageTabs from './components/page-tabs.vue';
import SidebarMenu from './components/sidebar-menu.vue';
import WorkspaceTools from './components/workspace-tools.vue';

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const route = useRoute();
const { isSidebarCollapsed } = storeToRefs(usePreferencesStore());
const { isDrawerOpen, isSearchOpen, isWorkspaceMaximized } = storeToRefs(useAppStore());
const { status, pageRevisions } = useMicroAppStore();
const { notification } = storeToRefs(useNotificationStore());
const isLoginPage = computed(() => !session.snapshot.value || route.matched.some((record) => record.components?.login));
const isHomePage = computed(() => route.name === homePage.key);
const currentModule = computed(() => currentTarget(route));
const currentPage = computed(() => {
    const module = currentModule.value;
    return module?.hasCatalog ? module.pages.find((page) => page.path === route.path) : module?.pages[0];
});
const currentGroup = computed(() =>
    currentModule.value?.groups?.find((group) => group.id === currentPage.value?.group),
);
const isScreenLocked = ref(!!session.snapshot.value && sessionStorage.getItem(screenLockKey) !== null);
const isModuleReady = computed(() => currentModule.value && status.get(currentModule.value.name) === 'ready');
const viewKey = computed(() =>
    currentModule.value?.kind === 'host' ? `${route.path}:${pageRevisions.get(route.path) ?? 0}` : undefined,
);
const pageTitle = computed(() => {
    const page = isHomePage.value ? homePage : currentPage.value;
    return page ? getLocalizedTitle(page) : t('shell.workspace');
});
const sidebarLabel = computed(() => (isSidebarCollapsed.value ? t('shell.expand') : t('shell.collapse')));
const menuButtonRef = ref<HTMLButtonElement>();
const closeButtonRef = ref<HTMLButtonElement>();
const mobileMediaQuery = window.matchMedia('(max-width: 820px)');

function closeDrawer() {
    isDrawerOpen.value = false;
}

/** 模态窗口、输入法与子控件优先处理按键，避免一次 Escape 退出多层界面。 */
function handleGlobalKeydown(event: KeyboardEvent) {
    if (
        isLoginPage.value ||
        isScreenLocked.value ||
        event.defaultPrevented ||
        event.isComposing ||
        document.querySelector('dialog[open]')
    ) {
        return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        closeDrawer();
        isSearchOpen.value = true;
    } else if (event.key === 'Escape' && !document.fullscreenElement) {
        if (isDrawerOpen.value) {
            closeDrawer();
        } else {
            isWorkspaceMaximized.value = false;
        }
    }
}
window.addEventListener('keydown', handleGlobalKeydown);
mobileMediaQuery.addEventListener('change', closeDrawer);
onUnmounted(() => {
    window.removeEventListener('keydown', handleGlobalKeydown);
    mobileMediaQuery.removeEventListener('change', closeDrawer);
});
watch(() => route.fullPath, closeDrawer);
watch(
    currentPage,
    (page) => {
        if (page && session.snapshot.value) {
            recordPageVisit(page.key);
        }
    },
    { immediate: true },
);
watch(isDrawerOpen, async (isOpen) => {
    await nextTick();
    (isOpen ? closeButtonRef : menuButtonRef).value?.focus();
});
watchEffect(() => {
    document.title = `${isLoginPage.value ? t('common.login') : isScreenLocked.value ? t('lock.locked') : pageTitle.value} · Prism Web`;
});

watch(session.snapshot, (view) => {
    isScreenLocked.value = !!view && sessionStorage.getItem(screenLockKey) !== null;
});
</script>

<template>
    <router-view name="login" />
    <div
        v-show="!isLoginPage"
        class="shell"
        :class="{ collapsed: isSidebarCollapsed, maximized: isWorkspaceMaximized, 'drawer-open': isDrawerOpen }"
    >
        <transition name="drawer-mask">
            <div v-if="isDrawerOpen" class="sidebar-mask" @click="closeDrawer"></div>
        </transition>
        <aside v-if="!isLoginPage" id="app-sidebar" class="sidebar">
            <div class="sidebar-brand">
                <sys-ui-brand-mark />
                <button
                    ref="closeButtonRef"
                    class="m-icon-button mobile-nav"
                    type="button"
                    :aria-label="t('shell.closeNavigation')"
                    @click="closeDrawer"
                >
                    <sys-ui-icon name="close" />
                </button>
            </div>
            <sidebar-menu
                :page="currentPage"
                :compact="isSidebarCollapsed && !isDrawerOpen"
                :drawer-open="isDrawerOpen"
                @expand="isSidebarCollapsed = false"
                @navigate="closeDrawer"
            />
        </aside>
        <div class="workspace" :inert="isDrawerOpen">
            <div v-if="!isLoginPage" class="workspace-header">
                <header v-show="!isWorkspaceMaximized" class="topbar">
                    <button
                        ref="menuButtonRef"
                        type="button"
                        class="m-icon-button mobile-nav"
                        aria-controls="app-sidebar"
                        :aria-expanded="isDrawerOpen"
                        :aria-label="t('shell.openNavigation')"
                        @click="isDrawerOpen = true"
                    >
                        <sys-ui-icon name="menu" size="lg" />
                    </button>
                    <button
                        type="button"
                        class="m-icon-button desktop-nav"
                        :aria-label="sidebarLabel"
                        :title="sidebarLabel"
                        :aria-expanded="!isSidebarCollapsed"
                        aria-controls="app-sidebar"
                        @click="isSidebarCollapsed = !isSidebarCollapsed"
                    >
                        <sys-ui-icon name="sidebar" size="lg" />
                    </button>
                    <div v-if="currentModule" class="breadcrumb">
                        <sys-ui-module-icon :icon="currentModule.icon" />
                        <router-link :to="currentModule.path">{{
                            currentModule.hasCatalog ? getLocalizedTitle(currentModule) : t('shell.workspace')
                        }}</router-link>
                        <sys-ui-icon name="right" size="xs" />
                        <template v-if="currentGroup">
                            <span>{{ getLocalizedTitle(currentGroup) }}</span>
                            <sys-ui-icon name="right" size="xs" />
                        </template>
                    </div>
                    <strong class="page-name">{{ pageTitle }}</strong>
                    <workspace-tools
                        v-model:locked="isScreenLocked"
                        :module="currentModule"
                        :page="currentPage"
                        @search="isSearchOpen = true"
                        @logout="session.signOut()"
                    />
                </header>
                <page-tabs :page="currentPage" />
                <page-search v-model:open="isSearchOpen" />
            </div>
            <main class="workspace-main">
                <router-view v-slot="{ Component }">
                    <component :is="Component" v-if="isHomePage" @search="isSearchOpen = true" />
                    <component :is="Component" v-else :key="viewKey" />
                </router-view>
                <!-- 跨路由保留挂载点，供 Qiankun 完成旧实例的卸载。 -->
                <div v-show="isModuleReady" id="micro-container"></div>
            </main>
        </div>
        <div role="status" class="host-notification">{{ notification }}</div>
    </div>
</template>
