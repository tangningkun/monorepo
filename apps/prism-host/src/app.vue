<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue';
import { computed, onUnmounted, ref, watch, watchEffect } from 'vue';
import { useRoute } from 'vue-router';
import { storeToRefs } from '@prism/stores';
import { useI18n, useLocalizedTitle, PrismBrandMark, PrismModuleIcon, PrismIcon } from '@prism/ui';
import { currentTarget } from '@/modules';
import { homePage, recordPageVisit } from '@/router/home';
import { session } from '@/session';
import { useAppStore } from '@/stores/app';
import { useMicroAppStore } from '@/stores/micro-app';
import { useNotificationStore } from '@/stores/notifications';
import { usePreferencesStore } from '@/stores/preferences';
import { screenLockKey } from './session/screen-lock';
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
const menuButtonRef = ref<InstanceType<typeof AButton>>();
const closeButtonRef = ref<InstanceType<typeof AButton>>();
const mobileMediaQuery = window.matchMedia('(max-width: 820px)');

/** 窄屏导航完成或打开全局搜索前关闭侧栏，解除主区域的交互限制。 */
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
        document.querySelector('dialog[open], .ant-drawer-open') ||
        Array.from(document.querySelectorAll('.ant-modal-wrap')).some((modal) => modal.getClientRects().length)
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
watch(
    isDrawerOpen,
    (isOpen) => {
        if (mobileMediaQuery.matches && !isSearchOpen.value) {
            (isOpen ? closeButtonRef : menuButtonRef).value?.$el.focus({ preventScroll: true });
        }
    },
    { flush: 'post' },
);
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
        class="shell grid"
        :class="{ collapsed: isSidebarCollapsed, maximized: isWorkspaceMaximized, 'drawer-open': isDrawerOpen }"
    >
        <transition name="drawer-mask">
            <div v-if="isDrawerOpen" class="sidebar-mask" @click="closeDrawer"></div>
        </transition>
        <aside v-if="!isLoginPage" id="app-sidebar" class="sidebar">
            <div class="sidebar-brand flex items-center">
                <prism-brand-mark />
                <a-button
                    ref="closeButtonRef"
                    class="m-icon-button mobile-nav"
                    type="text"
                    :aria-label="t('shell.closeNavigation')"
                    @click="closeDrawer"
                >
                    <prism-icon name="close" />
                </a-button>
            </div>
            <sidebar-menu
                :page="currentPage"
                :compact="isSidebarCollapsed && !isDrawerOpen"
                :drawer-open="isDrawerOpen"
                @expand="isSidebarCollapsed = false"
                @navigate="closeDrawer"
            />
        </aside>
        <div class="workspace min-w-0" :inert="isDrawerOpen">
            <div v-if="!isLoginPage" class="workspace-header">
                <header v-show="!isWorkspaceMaximized" class="topbar flex items-center">
                    <a-button
                        ref="menuButtonRef"
                        type="text"
                        class="m-icon-button mobile-nav"
                        aria-controls="app-sidebar"
                        :aria-expanded="isDrawerOpen"
                        :aria-label="t('shell.openNavigation')"
                        @click="isDrawerOpen = true"
                    >
                        <prism-icon name="menu" size="lg" />
                    </a-button>
                    <a-button
                        type="text"
                        class="m-icon-button desktop-nav"
                        :aria-label="sidebarLabel"
                        :title="sidebarLabel"
                        :aria-expanded="!isSidebarCollapsed"
                        aria-controls="app-sidebar"
                        @click="isSidebarCollapsed = !isSidebarCollapsed"
                    >
                        <prism-icon name="sidebar" size="lg" />
                    </a-button>
                    <div v-if="currentModule" class="breadcrumb flex items-center">
                        <prism-module-icon :icon="currentModule.icon" />
                        <router-link :to="currentModule.path">{{
                            currentModule.hasCatalog ? getLocalizedTitle(currentModule) : t('shell.workspace')
                        }}</router-link>
                        <prism-icon name="right" size="xs" />
                        <template v-if="currentGroup">
                            <span>{{ getLocalizedTitle(currentGroup) }}</span>
                            <prism-icon name="right" size="xs" />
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

<style scoped lang="scss">
.shell {
    grid-template-columns: clamp(234px, 17em, 280px) minmax(0, 1fr);
    transition: grid-template-columns var(--m-motion-slow) var(--m-ease-out);
}

.sidebar {
    position: sticky;
    top: 0;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-columns: minmax(0, 1fr);
    height: 100vh;
    height: 100dvh;
    min-width: 0;
    overflow: hidden;
    padding: 0 10px;
    background: var(--m-surface);
    border-right: 1px solid var(--m-line);
}

.sidebar-brand {
    height: 54px;
    justify-content: space-between;
    padding-inline: 10px;
}

.workspace {
    --topbar-height: 54px;
    --tabbar-height: 40px;
    --m-sticky-offset: calc(var(--topbar-height) + var(--tabbar-height));
}

.workspace-header {
    /* 两行共用粘性定位层，弹出菜单不受标签横向滚动区域的裁剪。 */
    position: sticky;
    top: 0;
    z-index: 5;
}

.topbar {
    height: var(--topbar-height);
    gap: 4px;
    padding-inline: 12px 18px;
    background: var(--m-surface);
    border-bottom: 1px solid var(--m-line);
}

.breadcrumb {
    min-width: 0;
    max-width: 42%;
    overflow: hidden;
    color: var(--m-muted);
    gap: 10px;
    margin-inline: 6px;
    white-space: nowrap;

    a {
        color: inherit;
    }

    a:hover {
        color: var(--m-primary);
    }
}

.page-name {
    min-width: 0;
    margin-right: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: var(--m-weight-medium);
}

.shell.maximized {
    /* 最大化只改变布局，保持原有微应用和标签缓存。 */
    display: block;

    .sidebar {
        display: none;
    }

    .workspace-main {
        --m-sticky-offset: var(--tabbar-height);

        max-width: none;
    }
}

.workspace-main {
    max-width: 1560px;
    margin: 0 auto;
    padding: 18px clamp(16px, 2vw, 32px) 36px;
}

.host-notification:not(:empty) {
    position: fixed;
    right: 20px;
    bottom: 20px;
    max-width: min(400px, 75vw);
    padding: 14px 20px;
    border-radius: var(--m-radius-lg);
    color: var(--m-surface);
    background: var(--m-text);
    box-shadow: var(--m-popup-shadow);
    overflow-wrap: anywhere;
}

.m-icon-button.mobile-nav {
    display: none;
}

@media (width <= 1160px) {
    .breadcrumb {
        display: none;
    }
}

@media (width > 820px) {
    .shell.collapsed {
        grid-template-columns: 74px minmax(0, 1fr);
    }

    .collapsed .sidebar-brand {
        padding-inline: 0;
        justify-content: center;
    }

    .collapsed .sidebar :deep(.m-brand span) {
        display: none;
    }
}

@media (width <= 820px) {
    .shell {
        display: block;
    }

    .sidebar {
        position: fixed;
        z-index: 12;
        left: 0;
        width: min(85vw, 290px);
        visibility: hidden;
        transform: translateX(-100%);
        transition:
            transform var(--m-motion-slow) var(--m-ease-out),
            visibility 0s var(--m-motion-slow);
    }

    .drawer-open .sidebar {
        visibility: visible;
        transform: translateX(0);
        transition-delay: 0s;
    }

    .drawer-mask-enter-active,
    .drawer-mask-leave-active {
        transition: opacity var(--m-motion-normal) var(--m-ease-standard);
    }

    .drawer-mask-enter-from,
    .drawer-mask-leave-to {
        opacity: 0;
    }

    .sidebar-mask {
        position: fixed;
        z-index: 11;
        inset: 0;
        background: rgb(10 20 40 / 40%);
    }

    .m-icon-button.mobile-nav {
        /* 避免 Ant 的 transition: all 延迟继承侧栏的可见性，导致打开时无法聚焦。 */
        display: inline-flex;
        transition: var(--m-transition-color);
    }

    .topbar .desktop-nav {
        display: none;
    }

    .workspace {
        --topbar-height: 56px;
    }

    .topbar {
        gap: 3px;
        padding: 0 10px;
    }

    .workspace-main {
        padding: 12px;
    }
}
</style>
