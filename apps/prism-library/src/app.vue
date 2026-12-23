<script setup lang="ts">
import { computed, ref } from 'vue';
import { Input as AInput, Select as ASelect } from 'ant-design-vue';
import { useRoute, useRouter } from 'vue-router';
import { useMicro, type PageGroup, type PublicPage } from '@prism/micro';
import PageOutlet from '@prism/micro/page-outlet';
import { pageSections } from '@prism/micro/registration';
import { PrismIcon, PrismStandaloneBar, PrismModuleIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import { createSearchMatcher } from '@prism/utils';
import { examples, library } from './catalog';

const { host, basePath } = useMicro();
const standaloneEntry = host?.modules.find((module) => module.basePath === basePath)?.entry;
const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const sections = pageSections(library.pages, library.groups);
const searchQuery = ref('');
const preview = computed(() =>
    !host && typeof route.query.preview === 'string' && examples.some(({ id }) => id === route.name)
        ? route.query.preview
        : undefined,
);

/** 桌面目录和移动选择器共享中英文标题、分组和稳定标识，不加载示例源码。 */
function keywords(page: PublicPage, group?: PageGroup) {
    return [page.title, page.titleEn, page.id, group?.title, group?.titleEn].join(' ');
}
const results = computed(() => {
    const matches = createSearchMatcher(searchQuery.value);
    return sections
        .map(({ group, pages }) => ({ group, pages: pages.filter((page) => matches(keywords(page, group))) }))
        .filter(({ pages }) => pages.length);
});

/** 按 Enter 打开首个匹配项，输入法选词时保持检索状态。 */
function handleSearchEnter(event: KeyboardEvent) {
    if (searchQuery.value.trim() && !event.isComposing && event.keyCode !== 229) {
        handlePageChange(results.value[0]?.pages[0].id);
    }
}
const pageTitle = computed(() => {
    const page = library.pages.find(({ id }) => id === route.name);
    return page ? getLocalizedTitle(page) : t('library.title');
});

/** 仅为共享详情视图提供示例 ID 和当前语言的标题；独立页面不接收示例参数。 */
function getExampleProps(page: PublicPage) {
    if (examples.some(({ id }) => id === page.id)) {
        const standaloneUrl = host
            ? standaloneEntry && new URL(page.path, standaloneEntry).href
            : router.resolve({ name: page.id }).href;
        return { id: page.id, title: getLocalizedTitle(page), standaloneUrl, preview: preview.value };
    }
}

const pageOptions = computed(() =>
    sections.map(({ group, pages }) => ({
        label: group ? getLocalizedTitle(group) : t('library.title'),
        options: pages.map((page) => ({
            value: page.id,
            label: getLocalizedTitle(page),
            keywords: keywords(page, group),
        })),
    })),
);

/** 独立导航选择页面时按注册名跳转，忽略非字符串选项。 */
function handlePageChange(name: unknown) {
    if (typeof name === 'string') {
        searchQuery.value = '';
        void router.push({ name });
    }
}
</script>

<template>
    <prism-standalone-bar v-if="!host" :page-title="pageTitle" />
    <div :class="{ 'm-standalone': !host, 'library-layout': !host && !preview }">
        <nav v-if="!host && !preview" class="m-card library-nav" :aria-label="t('library.navigation')">
            <div class="library-search">
                <a-input
                    v-model:value="searchQuery"
                    allow-clear
                    :aria-label="t('library.search')"
                    :placeholder="t('library.search')"
                    @press-enter="handleSearchEnter"
                >
                    <template #prefix><prism-icon name="search" size="sm" /></template>
                </a-input>
                <p v-if="!results.length" role="status">{{ t('library.noMatches') }}</p>
            </div>
            <a-select
                class="library-picker w-full"
                show-search
                option-filter-prop="keywords"
                :aria-label="t('library.choose')"
                :value="typeof route.name === 'string' ? route.name : undefined"
                :options="pageOptions"
                @change="handlePageChange"
            />
            <div v-for="section in results" :key="section.group?.id" class="library-section">
                <strong>{{ section.group ? getLocalizedTitle(section.group) : t('library.title') }}</strong>
                <router-link
                    v-for="page in section.pages"
                    :key="page.id"
                    :to="{ name: page.id }"
                    @click="searchQuery = ''"
                >
                    <prism-module-icon :icon="page.icon" size="md" />{{ getLocalizedTitle(page) }}
                </router-link>
            </div>
        </nav>
        <div class="library-content">
            <page-outlet :catalog="library" :view-props="getExampleProps" />
        </div>
    </div>
</template>

<style scoped lang="scss">
.library-layout {
    display: grid;
    grid-template-columns: minmax(200px, 14em) minmax(0, 1fr);
    gap: var(--m-gap);
    align-items: start;
    max-width: 1520px;
}

.library-content {
    min-width: 0;
    overflow-wrap: anywhere;
}

.library-nav {
    position: sticky;
    top: var(--m-gap);
    max-height: calc(100dvh - 2 * var(--m-gap));
    overflow: auto;
    padding: 10px;

    .library-picker {
        display: none;
    }

    .library-search {
        position: sticky;
        top: -10px;
        z-index: 1;
        padding-block: 8px;
        background: var(--m-surface);
        color: var(--m-muted);
    }

    strong {
        display: block;
        margin: 12px 10px 4px;
        font-size: var(--m-font-sm);
        color: var(--m-muted);
    }

    a {
        display: flex;
        gap: 10px;
        align-items: center;
        color: var(--m-secondary);
        min-height: var(--m-hit-size);
        padding: 4px 10px;
        transition: var(--m-transition-color);
        border-radius: var(--m-radius-md);

        &:hover {
            background: var(--m-hover);
        }

        &[aria-current] {
            color: var(--m-primary);
            background: var(--m-soft);
        }
    }
}

@media (width <= 900px) {
    .library-layout {
        grid-template-columns: minmax(0, 1fr);
    }

    .library-nav {
        position: static;
        padding: 4px 12px;

        .library-picker {
            display: inline-flex;
        }

        .library-section,
        .library-search {
            display: none;
        }
    }
}
</style>
