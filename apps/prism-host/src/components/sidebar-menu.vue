<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { pageSections } from '@prism/micro/registration';
import { useI18n, useLocalizedTitle, PrismModuleIcon } from '@prism/ui';
import { modules } from '@/modules';
import type { ShellPage } from '@/modules/registry';
import { homePage } from '@/router/home';
import SidebarBranch from './sidebar-branch.vue';

const props = defineProps<{ page?: ShellPage; compact: boolean; drawerOpen: boolean }>();
const emit = defineEmits<{ expand: []; navigate: [] }>();
const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const navigationRef = ref<HTMLElement>();
const menu = computed(() =>
    modules.value.map((module) => ({
        module,
        sections: pageSections(module.pages, module.groups),
    })),
);

/** 只滚动菜单本身，不改变工作区的阅读位置；展开动画结束时再校准一次。 */
function revealPage() {
    const navigation = navigationRef.value;
    const active = navigation?.querySelector<HTMLElement>('[aria-current="page"]');
    if (navigation && active && !props.compact && !active.closest('[inert]')) {
        const viewport = navigation.getBoundingClientRect();
        const row = active.getBoundingClientRect();
        navigation.scrollTop += Math.min(0, row.top - viewport.top) + Math.max(0, row.bottom - viewport.bottom);
    }
}
watch(
    () => [props.page, props.drawerOpen, props.compact],
    () => nextTick(revealPage),
    { immediate: true },
);
</script>

<template>
    <nav
        ref="navigationRef"
        class="overflow-x-hidden overflow-y-auto overscroll-contain"
        :aria-label="t('shell.navigation')"
        :class="{ compact }"
    >
        <div class="menu-entry home-entry">
            <router-link
                :to="homePage.path"
                class="menu-row"
                exact-active-class="selected"
                :aria-label="getLocalizedTitle(homePage)"
                :title="getLocalizedTitle(homePage)"
                @click="emit('navigate')"
            >
                <prism-module-icon :icon="homePage.icon" />
                <span>{{ getLocalizedTitle(homePage) }}</span>
            </router-link>
        </div>
        <div v-for="{ module, sections } in menu" :key="module.name" class="menu-entry">
            <sidebar-branch
                :item="module.hasCatalog ? module : undefined"
                :active-key="module.pages.find((entry) => entry.key === page?.key)?.key"
                :compact="compact"
                @expand="emit('expand')"
                @opened="revealPage"
            >
                <sidebar-branch
                    v-for="{ group, pages } in sections"
                    :key="group?.id ?? ''"
                    :item="group"
                    :active-key="pages.find((entry) => entry.key === page?.key)?.key"
                    @opened="revealPage"
                >
                    <router-link
                        v-for="entry in pages"
                        :key="entry.key"
                        :to="entry.path"
                        class="menu-row"
                        :class="{ selected: page?.key === entry.key }"
                        :aria-label="getLocalizedTitle(entry)"
                        :title="getLocalizedTitle(entry)"
                        @click="emit('navigate')"
                    >
                        <prism-module-icon :icon="entry.icon" :size="module.hasCatalog ? 'md' : 'lg'" />
                        <span>{{ getLocalizedTitle(entry) }}</span>
                    </router-link>
                </sidebar-branch>
            </sidebar-branch>
        </div>
    </nav>
</template>

<style scoped lang="scss">
nav {
    scrollbar-width: thin;
    padding-block: 10px 22px;
}

.menu-entry + .menu-entry {
    margin-top: 4px;
}

.home-entry {
    border-bottom: 1px solid var(--m-line);
    margin-bottom: 10px;
    padding-bottom: 10px;
}

nav :deep(.menu-row) {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: auto;
    white-space: normal;
    min-height: calc(var(--m-hit-size) + 6px);
    border: 0;
    border-radius: var(--m-radius-md);
    padding: 8px 12px;
    text-align: left;
    color: var(--m-secondary);
    font-weight: var(--m-weight-medium);
    overflow-wrap: anywhere;
    transition:
        var(--m-transition-color),
        transform var(--m-motion-fast) var(--m-ease-out);
}

nav :deep(.menu-row > svg) {
    flex: none;
}

nav :deep(.branch-content .menu-row) {
    min-height: var(--m-hit-size);
    font-size: var(--m-font-sm);
    margin-block: 2px;
    padding-inline: 10px;
}

nav :deep(.menu-row:hover) {
    background-color: var(--m-hover);
    color: var(--m-primary);
}

nav :deep(.menu-row:active) {
    transform: scale(0.98);
}

nav :deep(.menu-row:focus-visible) {
    outline-offset: -2px;
}

nav :deep(.menu-row.active-branch),
nav :deep(.menu-row.selected) {
    color: var(--m-primary);
    font-weight: var(--m-weight-semibold);
}

nav :deep(.menu-row.selected),
.compact :deep(.menu-row.active-branch) {
    background-color: var(--m-soft);
}

.menu-row::before {
    content: '';
    position: absolute;
    left: 0;
    width: 3px;
    height: 50%;
    border-radius: var(--m-radius-sm);
    background-color: var(--m-primary);
    transform: scaleY(0);
    transition: transform var(--m-motion-normal) var(--m-ease-out);
}

.menu-row.selected::before {
    transform: scaleY(1);
}

.compact :deep(.menu-row) {
    justify-content: center;
    padding-inline: 0;
}

.compact :deep(.menu-row span),
.compact :deep(.menu-arrow) {
    display: none;
}
</style>
