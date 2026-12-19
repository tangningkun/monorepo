<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { SysUiStandaloneBar, SysUiModuleIcon, useLocalizedTitle } from '@prism/ui';
import { useMicro, type PageCatalog } from './index';
import { sortByOrder } from './registration';
import PageOutlet from './page-outlet.vue';

const props = defineProps<{ catalog: PageCatalog; title: string }>();
const { host } = useMicro();
const route = useRoute();
const label = useLocalizedTitle();
const pages = computed(() => sortByOrder(props.catalog.pages));
const current = computed(() => pages.value.find((page) => page.id === route.name));
</script>

<template>
    <sys-ui-standalone-bar v-if="!host" :page-title="current ? label(current) : title" />
    <div :class="{ 'm-standalone': !host }">
        <nav v-if="host?.navigation?.version !== 1" :aria-label="title">
            <router-link v-for="page in pages" :key="page.id" :to="{ name: page.id }">
                <sys-ui-module-icon v-if="page.icon" :icon="page.icon" size="sm" />{{ label(page) }}
            </router-link>
        </nav>
        <page-outlet :catalog="catalog" />
    </div>
</template>

<style scoped lang="scss">
nav {
    display: flex;
    gap: 26px;
    margin-bottom: var(--m-gap);
    border-bottom: 1px solid var(--m-line);
    overflow-x: auto;
    white-space: nowrap;
}

a {
    display: flex;
    align-items: center;
    padding: 2px 1px 12px;
    gap: 7px;
    border-bottom: 2px solid transparent;
    color: var(--m-secondary);
}

.router-link-active {
    color: var(--m-primary);
    font-weight: var(--m-weight-semibold);
    border-color: var(--m-primary);
}

@media (width <= 620px) {
    nav {
        gap: 14px;
        font-size: var(--m-font-sm);
    }

    .m-icon {
        display: none;
    }
}
</style>
