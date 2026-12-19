<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n, useLocalizedTitle, SysUiDialog, SysUiEmpty, SysUiIcon, SysUiInput, SysUiModuleIcon } from '@prism/ui';
import { modules } from '@/modules';
import { indexModule, matchesSearch } from '@/modules/search';
import { homePage } from '@/router/home';

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const isSearchOpen = defineModel<boolean>('open', { required: true });
const router = useRouter();
const searchInputRef = ref<InstanceType<typeof SysUiInput>>();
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
        nextTick(() => searchInputRef.value?.focus());
    }
});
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

function handleSearchEnter(event: KeyboardEvent) {
    // 关闭弹窗会将焦点还给触发按钮，阻止同一次回车再次点击它。
    event.preventDefault();
    selectSearchResult(selectedIndex.value);
}

function selectSearchResult(resultIndex: number) {
    const match = searchResults.value[resultIndex];
    if (match) {
        isSearchOpen.value = false;
        void router.push(match.page.path);
    }
}
</script>

<template>
    <sys-ui-dialog v-model:open="isSearchOpen" :title="searchTitle" :width="540" :close-label="t('ui.closeDialog')">
        <sys-ui-input
            ref="searchInputRef"
            v-model="searchQuery"
            type="search"
            size="lg"
            autofocus
            :aria-label="searchTitle"
            :placeholder="t('search.placeholder')"
            role="combobox"
            aria-expanded="true"
            aria-controls="page-results"
            :aria-activedescendant="searchResults.length ? `result-${selectedIndex}` : undefined"
            @keydown="handleSearchKeydown"
            @enter="handleSearchEnter"
        >
            <template #prefix><sys-ui-icon name="search" /></template>
        </sys-ui-input>
        <div id="page-results" ref="resultListRef" class="results" role="listbox" :aria-label="searchTitle">
            <button
                v-for="({ module, page }, index) in searchResults"
                :id="`result-${index}`"
                :key="page.key"
                type="button"
                role="option"
                tabindex="-1"
                :aria-selected="selectedIndex === index"
                @mousemove="selectedIndex = index"
                @click="selectSearchResult(index)"
            >
                <sys-ui-module-icon :icon="page.icon" />
                <span
                    ><small v-if="module?.hasCatalog">{{ getLocalizedTitle(module) }} / </small
                    >{{ getLocalizedTitle(page) }}</span
                >
                <sys-ui-icon v-if="selectedIndex === index" name="arrow" />
            </button>
        </div>
        <sys-ui-empty v-if="!searchResults.length" compact :description="t('search.empty')" />
        <template #footer
            ><small
                >↑ ↓ {{ t('search.select') }}&emsp;Enter {{ t('search.open') }}&emsp;Esc {{ t('common.close') }}</small
            ></template
        >
    </sys-ui-dialog>
</template>

<style scoped lang="scss">
.results {
    margin-top: 12px;
    max-height: 46dvh;
    overflow: auto;

    button {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        text-align: left;
        padding: 12px;
        border-radius: var(--m-radius-md);

        span {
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
