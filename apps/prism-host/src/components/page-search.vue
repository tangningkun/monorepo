<script setup lang="ts">
import { Button as AButton, Empty as AEmpty, Input as AInput, Modal as AModal } from 'ant-design-vue';
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n, useLocalizedTitle, PrismIcon, PrismModuleIcon } from '@prism/ui';
import { modules } from '@/modules';
import { indexModule, matchesSearch } from '@/modules/search';
import { homePage } from '@/router/home';

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const isSearchOpen = defineModel<boolean>('open', { required: true });
const router = useRouter();
const searchInputRef = ref<{ focus(): void }>();
const resultListRef = ref<HTMLElement>();
const searchQuery = ref('');
const selectedIndex = ref(0);
const searchTitle = computed(() => t('search.title'));

const searchIndex = computed(() => [
    { module: undefined, page: homePage, text: `${homePage.title} ${homePage.titleEn.toLowerCase()} ${homePage.path}` },
    ...modules.value.flatMap(indexModule),
]);
const searchResults = computed(() => searchIndex.value.filter(({ text }) => matchesSearch(text, searchQuery.value)));

watch(isSearchOpen, (isOpen) => {
    if (isOpen) {
        searchQuery.value = '';
        selectedIndex.value = 0;
    }
});
watch(
    [isSearchOpen, searchInputRef],
    ([open, input]) => {
        if (open) {
            input?.focus();
        }
    },
    { flush: 'post' },
);
watch(searchResults, () => {
    selectedIndex.value = 0;
});

/** 焦点停留在输入框，输入法选词期间不拦截上下键。 */
function handleSearchKeydown(event: KeyboardEvent) {
    const resultCount = searchResults.value.length;
    if (!resultCount || event.isComposing || !['ArrowUp', 'ArrowDown'].includes(event.key)) {
        return;
    }
    event.preventDefault();
    selectedIndex.value = (selectedIndex.value + (event.key === 'ArrowDown' ? 1 : -1) + resultCount) % resultCount;
    resultListRef.value?.children[selectedIndex.value]?.scrollIntoView({ block: 'nearest' });
}

/** 非输入法组词状态下用回车打开当前结果，防止焦点回到按钮后再次触发。 */
function handleSearchEnter(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229) {
        return;
    }
    event.preventDefault();
    selectSearchResult(selectedIndex.value);
}

/** 按当前结果索引关闭搜索框并跳转，索引失效时保持搜索框打开。 */
function selectSearchResult(resultIndex: number) {
    const match = searchResults.value[resultIndex];
    if (match) {
        isSearchOpen.value = false;
        void router.push(match.page.path);
    }
}
</script>

<template>
    <a-modal v-model:open="isSearchOpen" centered destroy-on-close :title="searchTitle" :width="540">
        <a-input
            ref="searchInputRef"
            v-model:value="searchQuery"
            type="search"
            size="large"
            autofocus
            :aria-label="searchTitle"
            :placeholder="t('search.placeholder')"
            role="combobox"
            aria-expanded="true"
            aria-controls="page-results"
            :aria-activedescendant="searchResults.length ? `result-${selectedIndex}` : undefined"
            @keydown="handleSearchKeydown"
            @press-enter="handleSearchEnter"
        >
            <template #prefix><prism-icon name="search" /></template>
        </a-input>
        <div
            id="page-results"
            ref="resultListRef"
            class="results mt-3 max-h-[46dvh] overflow-auto"
            role="listbox"
            :aria-label="searchTitle"
        >
            <a-button
                v-for="({ module, page }, index) in searchResults"
                :id="`result-${index}`"
                :key="page.key"
                type="text"
                role="option"
                tabindex="-1"
                :aria-selected="selectedIndex === index"
                @mousemove="selectedIndex = index"
                @click="selectSearchResult(index)"
            >
                <prism-module-icon :icon="page.icon" />
                <span
                    ><small v-if="module?.hasCatalog">{{ getLocalizedTitle(module) }} / </small
                    >{{ getLocalizedTitle(page) }}</span
                >
                <prism-icon v-if="selectedIndex === index" name="arrow" />
            </a-button>
        </div>
        <a-empty v-if="!searchResults.length" :image="AEmpty.PRESENTED_IMAGE_SIMPLE" :description="t('search.empty')" />
        <template #footer
            ><small
                >↑ ↓ {{ t('search.select') }}&emsp;Enter {{ t('search.open') }}&emsp;Esc {{ t('common.close') }}</small
            ></template
        >
    </a-modal>
</template>

<style scoped lang="scss">
.results {
    .ant-btn {
        height: auto;
        white-space: normal;
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        text-align: left;
        padding: 12px;
        border-radius: var(--m-radius-md);

        > span {
            flex: 1;
        }

        &[aria-selected='true'] {
            background: var(--m-soft);
            color: var(--m-primary);
        }
    }
}

small {
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}
</style>
