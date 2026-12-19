<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onDeactivated, ref, useId, watch } from 'vue';
import { SysUiIcon, useI18n } from '@prism/ui';
import {
    filterIcons,
    iconCatalog,
    iconCategories,
    iconSources,
    type IconCategory,
    type IconProvider,
} from '../icon-catalog';
import { iconSvgSource } from '../icon-source';
import { iconNotices } from '../icon-notices';

const { t, locale } = useI18n();
const searchQuery = ref('');
const selectedProvider = ref<IconProvider | 'all'>('all');
const selectedCategory = ref<IconCategory | 'all'>('all');
const selectedIcon = ref(iconCatalog.find(({ name }) => name === 'dashboard')!);
const previewRef = ref<HTMLElement>();
const sourceRef = ref<HTMLElement>();
const sourceId = useId();
const sourceKind = ref<'vue' | 'svg'>('vue');
const svgSource = ref('');
const feedback = ref('');
let copyVersion = 0;
const iconSnippet = computed(() => `<sys-ui-icon name="${selectedIcon.value.name}" size="xl" />`);
const displayedSource = computed(() => (sourceKind.value === 'svg' ? svgSource.value : iconSnippet.value));
const sourceAttribution = computed(() => iconSources[selectedIcon.value.provider]);
const filteredIcons = computed(() => filterIcons(searchQuery.value, selectedCategory.value, selectedProvider.value));
const customExample = `<script setup lang="ts">
import { SysUiIcon } from '@prism/ui';
import CustomIcon from './icons/custom-icon.vue';
<\/script>

<template>
    <sys-ui-icon :icon="CustomIcon" size="xl" />
</template>`;

function resetFeedback() {
    copyVersion++;
    feedback.value = '';
}

async function updateSvgSource() {
    svgSource.value = '';
    await nextTick();
    const svg = previewRef.value?.querySelector('svg');
    if (!svg) {
        feedback.value = 'icons.svgFailed';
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
onDeactivated(resetFeedback);
onBeforeUnmount(resetFeedback);

async function copySource() {
    resetFeedback();
    const version = copyVersion;
    const source = displayedSource.value;
    if (!source) {
        feedback.value = 'icons.svgFailed';
        return;
    }
    try {
        await navigator.clipboard.writeText(source);
        if (version === copyVersion) {
            feedback.value = 'icons.copied';
        }
    } catch {
        if (version !== copyVersion) {
            return;
        }
        feedback.value = 'icons.manual';
        await nextTick();
        const code = sourceRef.value;
        if (version === copyVersion && code?.isConnected) {
            code.ownerDocument.getSelection()?.selectAllChildren(code);
        }
    }
}

function downloadSvg() {
    resetFeedback();
    if (!svgSource.value) {
        feedback.value = 'icons.svgFailed';
        return;
    }
    try {
        const url = URL.createObjectURL(new Blob([svgSource.value], { type: 'image/svg+xml;charset=utf-8' }));
        try {
            const link = document.createElement('a');
            link.href = url;
            link.download = `${selectedIcon.value.name.replace(/:/g, '-')}.svg`;
            link.click();
        } finally {
            setTimeout(() => URL.revokeObjectURL(url), 0);
        }
    } catch {
        feedback.value = 'icons.downloadFailed';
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
        <div class="icon-search">
            <label>
                <span>{{ t('icons.source') }}</span>
                <select v-model="selectedProvider" class="m-input">
                    <option value="all">{{ t('icons.all') }}</option>
                    <option>Lucide</option>
                    <option>Iconify</option>
                    <option>Prism</option>
                </select>
            </label>
            <label>
                <span>{{ t('icons.category') }}</span>
                <select v-model="selectedCategory" class="m-input">
                    <option value="all">{{ t('icons.all') }}</option>
                    <option v-for="category in iconCategories" :key="category.id" :value="category.id">
                        {{ locale === 'en' ? category.labelEn : category.label }}
                    </option>
                </select>
            </label>
            <label class="icon-query">
                <span>{{ t('icons.searchLabel') }}</span>
                <input v-model="searchQuery" type="search" class="m-input" :placeholder="t('icons.search')" />
            </label>
        </div>
        <div class="icon-example">
            <div class="icon-preview-heading">
                <span ref="previewRef" class="icon-preview"><sys-ui-icon :name="selectedIcon.name" :size="48" /></span>
                <div>
                    <h2>{{ locale === 'en' ? selectedIcon.labelEn : selectedIcon.label }}</h2>
                    <code>{{ selectedIcon.name }}</code>
                    <a :href="sourceAttribution.url" target="_blank" rel="noopener noreferrer">
                        {{ sourceAttribution.name }}
                    </a>
                </div>
            </div>
            <div class="icon-source-actions">
                <label>
                    <span>{{ t('icons.format') }}</span>
                    <select v-model="sourceKind" class="m-input" :aria-controls="sourceId">
                        <option value="vue">Vue</option>
                        <option value="svg">SVG</option>
                    </select>
                </label>
                <button type="button" class="m-button" @click="copySource">
                    <sys-ui-icon name="copy" size="sm" />{{ t(sourceKind === 'svg' ? 'icons.copySvg' : 'icons.copy') }}
                </button>
                <button type="button" class="m-button" :disabled="!svgSource" @click="downloadSvg">
                    <sys-ui-icon name="download" size="sm" />{{ t('icons.download') }}
                </button>
            </div>
            <pre :id="sourceId"><code ref="sourceRef">{{ displayedSource }}</code></pre>
            <p class="icon-feedback" role="status">{{ feedback ? t(feedback) : '' }}</p>
        </div>
        <div v-if="filteredIcons.length" class="icon-grid">
            <button
                v-for="icon in filteredIcons"
                :key="icon.name"
                type="button"
                :aria-pressed="icon.name === selectedIcon.name"
                @click="selectedIcon = icon"
            >
                <sys-ui-icon :name="icon.name" size="xl" />
                <span>{{ locale === 'en' ? icon.labelEn : icon.label }}</span>
                <code>{{ icon.name }}</code>
            </button>
        </div>
        <p v-else role="status">{{ t('icons.empty') }}</p>
        <details class="icon-custom">
            <summary>{{ t('icons.customTitle') }}</summary>
            <p>{{ t('icons.customHelp') }}</p>
            <pre><code>{{ customExample }}</code></pre>
        </details>
    </section>
</template>

<style scoped lang="scss">
.icon-library .m-panel-heading,
.icon-source-actions {
    flex-wrap: wrap;
}

.icon-intro,
.icon-custom p {
    color: var(--m-muted);
    line-height: 1.6;
}

.icon-search,
.icon-source-actions,
.icon-preview-heading {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.icon-search {
    flex-wrap: wrap;
    align-items: flex-end;
}

.icon-search label,
.icon-source-actions label {
    display: grid;
    gap: 6px;
    min-width: 0;
    font-size: var(--m-font-sm);
}

.icon-query {
    flex: 1 1 220px;
}

.icon-search .m-input {
    width: 100%;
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

.icon-source-actions {
    margin-top: 16px;
    align-items: flex-end;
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

.icon-grid button {
    display: flex;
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

.icon-grid button[aria-pressed='true'],
.icon-grid button:hover {
    color: var(--m-primary);
    border-color: var(--m-primary);
    background: var(--m-soft);
}

.icon-custom {
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid var(--m-line);
}

.icon-custom summary {
    cursor: pointer;
    font-weight: var(--m-weight-semibold);
}
</style>
