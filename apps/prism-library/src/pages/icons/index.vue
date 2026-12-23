<script setup lang="ts">
import { downloadText } from '@prism/utils/download';
import { computed, nextTick, onDeactivated, ref, useId, watch } from 'vue';
import {
    Button as AButton,
    Collapse as ACollapse,
    CollapsePanel as ACollapsePanel,
    Input as AInput,
    Select as ASelect,
    TypographyLink as ATypographyLink,
} from 'ant-design-vue';
import { PrismIcon, useI18n, useTextCopy } from '@prism/ui';
import { filterIcons, iconCatalog, iconCategories, iconSources, type IconCategory, type IconProvider } from './catalog';
import { iconSvgSource } from './source';
import { iconNotices } from './notices';

const { t, locale } = useI18n();
const searchQuery = ref('');
const selectedProvider = ref<IconProvider | 'all'>('all');
const selectedCategory = ref<IconCategory | 'all'>('all');
const providerOptions = computed(() => [
    { value: 'all', label: t('icons.all') },
    ...Object.keys(iconSources).map((value) => ({ value, label: value })),
]);
const categoryOptions = computed(() => [
    { value: 'all', label: t('icons.all') },
    ...iconCategories.map(({ id, label, labelEn }) => ({ value: id, label: locale.value === 'en' ? labelEn : label })),
]);
const formatOptions = [
    { value: 'vue', label: 'Vue' },
    { value: 'svg', label: 'SVG' },
];
const selectedIcon = ref(iconCatalog.find(({ name }) => name === 'dashboard')!);
const previewRef = ref<HTMLElement>();
const sourceRef = ref<HTMLElement>();
const sourceId = useId();
const sourceKind = ref<'vue' | 'svg'>('vue');
const svgSource = ref('');
const { copy, reset, status: copyStatus } = useTextCopy();
const svgError = ref('');
const feedback = computed(() => {
    if (copyStatus.value === 'copied' || copyStatus.value === 'manual') {
        return `icons.${copyStatus.value}`;
    }
    return svgError.value;
});
const iconSnippet = computed(() => `<prism-icon name="${selectedIcon.value.name}" size="xl" />`);
const displayedSource = computed(() => (sourceKind.value === 'svg' ? svgSource.value : iconSnippet.value));
const sourceAttribution = computed(() => iconSources[selectedIcon.value.provider]);
const filteredIcons = computed(() => filterIcons(searchQuery.value, selectedCategory.value, selectedProvider.value));
const customExample = `<script setup lang="ts">
import { PrismIcon } from '@prism/ui';
import CustomIcon from './icons/custom-icon.vue';
<\/script>

<template>
    <prism-icon :icon="CustomIcon" size="xl" />
</template>`;

/** 切换图标、格式或离开页面时使上次复制结果失效。 */
function resetFeedback() {
    reset();
    svgError.value = '';
}

/** 等待预览渲染后序列化可信 SVG，缺失时清空旧源码并提示。 */
async function updateSvgSource() {
    svgSource.value = '';
    await nextTick();
    const svg = previewRef.value?.querySelector('svg');
    if (!svg) {
        svgError.value = 'icons.svgFailed';
        return;
    }
    svgSource.value = iconSvgSource(svg, sourceAttribution.value, iconNotices[selectedIcon.value.provider]);
}

watch(
    () => selectedIcon.value.name,
    () => {
        resetFeedback();
        void updateSvgSource();
    },
    { immediate: true, flush: 'post' },
);
watch(sourceKind, resetFeedback);
onDeactivated(() => {
    svgError.value = '';
});

/** 复制当前格式的源码；剪贴板不可用时选中文本，仅最新操作可更新反馈。 */
function copySource() {
    svgError.value = '';
    const source = displayedSource.value;
    if (!source) {
        svgError.value = 'icons.svgFailed';
        return;
    }
    void copy(source, () => {
        const code = sourceRef.value;
        if (code?.isConnected) {
            code.ownerDocument.getSelection()?.selectAllChildren(code);
        }
    });
}

/** 下载当前预览对应的 SVG，文件名使用图标业务键。 */
function downloadSvg() {
    resetFeedback();
    if (!svgSource.value) {
        svgError.value = 'icons.svgFailed';
        return;
    }
    try {
        downloadText(
            svgSource.value,
            `${selectedIcon.value.name.replace(/:/g, '-')}.svg`,
            'image/svg+xml;charset=utf-8',
        );
    } catch {
        svgError.value = 'icons.downloadFailed';
    }
}
</script>

<template>
    <section class="m-card icon-library">
        <div class="m-panel-heading">
            <h1 class="m-title">{{ t('icons.title', { count: iconCatalog.length }) }}</h1>
            <span role="status">{{ t('icons.results', { count: filteredIcons.length }) }}</span>
        </div>
        <p class="icon-intro">{{ t('icons.intro') }}</p>
        <div class="icon-search flex flex-wrap items-end gap-3">
            <label class="w-32">
                <span>{{ t('icons.source') }}</span>
                <a-select v-model:value="selectedProvider" :options="providerOptions" :aria-label="t('icons.source')" />
            </label>
            <label class="w-52">
                <span>{{ t('icons.category') }}</span>
                <a-select
                    v-model:value="selectedCategory"
                    :options="categoryOptions"
                    :aria-label="t('icons.category')"
                />
            </label>
            <label class="flex-[1_1_220px]">
                <span>{{ t('icons.searchLabel') }}</span>
                <a-input v-model:value="searchQuery" type="search" :placeholder="t('icons.search')" />
            </label>
        </div>
        <div class="icon-example">
            <div class="icon-preview-heading">
                <span ref="previewRef" class="icon-preview"><prism-icon :name="selectedIcon.name" :size="48" /></span>
                <div>
                    <h2>{{ locale === 'en' ? selectedIcon.labelEn : selectedIcon.label }}</h2>
                    <code>{{ selectedIcon.name }}</code>
                    <a-typography-link :href="sourceAttribution.url" target="_blank" rel="noopener noreferrer">
                        {{ sourceAttribution.name }}
                    </a-typography-link>
                </div>
            </div>
            <div class="icon-source-actions mt-4 flex flex-wrap items-end gap-3">
                <label class="w-24">
                    <span>{{ t('icons.format') }}</span>
                    <a-select
                        v-model:value="sourceKind"
                        :options="formatOptions"
                        :aria-label="t('icons.format')"
                        :aria-controls="sourceId"
                    />
                </label>
                <a-button :loading="copyStatus === 'pending'" @click="copySource">
                    <template #icon><prism-icon name="copy" size="sm" /></template>
                    {{ t(sourceKind === 'svg' ? 'icons.copySvg' : 'icons.copy') }}
                </a-button>
                <a-button :disabled="!svgSource" @click="downloadSvg">
                    <template #icon><prism-icon name="download" size="sm" /></template>
                    {{ t('icons.download') }}
                </a-button>
            </div>
            <pre :id="sourceId"><code ref="sourceRef">{{ displayedSource }}</code></pre>
            <p class="icon-feedback" role="status">{{ feedback ? t(feedback) : '' }}</p>
        </div>
        <div v-if="filteredIcons.length" class="icon-grid">
            <a-button
                v-for="icon in filteredIcons"
                :key="icon.name"
                class="icon-tile"
                :aria-pressed="icon.name === selectedIcon.name"
                @click="selectedIcon = icon"
            >
                <prism-icon :name="icon.name" size="xl" />
                <span>{{ locale === 'en' ? icon.labelEn : icon.label }}</span>
                <code>{{ icon.name }}</code>
            </a-button>
        </div>
        <p v-else role="status">{{ t('icons.empty') }}</p>
        <a-collapse class="icon-custom" ghost>
            <a-collapse-panel key="custom" :header="t('icons.customTitle')">
                <p>{{ t('icons.customHelp') }}</p>
                <pre><code>{{ customExample }}</code></pre>
            </a-collapse-panel>
        </a-collapse>
    </section>
</template>

<style scoped lang="scss">
.icon-library .m-panel-heading {
    flex-wrap: wrap;
}

.icon-intro,
.icon-custom p {
    color: var(--m-muted);
    line-height: 1.6;
}

.icon-preview-heading {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.icon-search label,
.icon-source-actions label {
    display: grid;
    gap: 6px;
    min-width: 0;
    font-size: var(--m-font-sm);
}

.icon-example {
    margin: 18px 0;
    padding: 16px;
    background: var(--m-soft);
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);
}

.icon-preview {
    display: grid;
    place-items: center;
    flex: none;
    width: 80px;
    height: 80px;
    color: var(--m-primary);
    background: var(--m-surface);
    border-radius: var(--m-radius-lg);
}

.icon-preview-heading > div {
    min-width: 0;
    overflow-wrap: anywhere;
}

.icon-preview-heading h2 {
    margin: 0 0 6px;
    font-size: var(--m-font-lg);
}

.icon-preview-heading a {
    display: block;
    margin-top: 6px;
    font-size: var(--m-font-xs);
    color: var(--m-primary);
}

.icon-library pre {
    max-width: 100%;
    max-height: 24rem;
    padding: 12px;
    overflow: auto;
    background: var(--m-surface);
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius);
    font-size: var(--m-font-xs);
    line-height: 1.6;
    tab-size: 4;
}

.icon-library pre code {
    user-select: text;
}

.icon-feedback {
    min-height: 1.5em;
    margin: 0;
    font-size: var(--m-font-sm);
}

.icon-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
    gap: 10px;
}

.icon-grid .icon-tile {
    display: flex;
    height: auto;
    white-space: normal;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 18px 8px;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);
    font-size: var(--m-font-sm);
    overflow-wrap: anywhere;
}

.icon-grid code {
    max-width: 100%;
    color: var(--m-muted);
    font-size: var(--m-font-xs);
}

.icon-grid .icon-tile[aria-pressed='true'],
.icon-grid .icon-tile:hover {
    color: var(--m-primary);
    border-color: var(--m-primary);
    background: var(--m-soft);
}

.icon-custom {
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid var(--m-line);
}
</style>
