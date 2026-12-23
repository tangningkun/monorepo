<script lang="ts">
import type { Component } from 'vue';

// 加载器不捕获场景实例；预览和按需读取的源码来自同一份 SFC。
const DEMOS = import.meta.glob<Component>('./demos/*-demo.vue', { import: 'default' });
const SOURCES = import.meta.glob<string>('./demos/*-demo.vue', { query: '?raw', import: 'default' });
</script>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { Button as AButton, Modal as AModal } from 'ant-design-vue';
import {
    defineAsyncView,
    PrismIcon,
    useDialogFocus,
    useI18n,
    useLocalizedTitle,
    useOverlayOpen,
    useTextCopy,
} from '@prism/ui';
import type { Scenario } from './gallery';

const props = defineProps<{ scenario: Scenario; index: number; standaloneUrl?: string }>();
const { t, locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const sourceId = useId();
const path = `./demos/${props.scenario.file}.vue`;
const demo = defineAsyncView(DEMOS[path]);
const isFullscreen = useOverlayOpen();
const previewTargetRef = ref<HTMLElement>();
const previewTitleRef = ref<HTMLElement>();
const previewRef = ref<HTMLElement>();
const previewHeight = ref(0);
const restoreFocus = useDialogFocus(
    () => isFullscreen.value,
    () => {
        previewTitleRef.value?.focus();
        return !!previewTitleRef.value;
    },
);

/** 移动已有示例而不是创建第二个实例；占住文档中的原高度以保留滚动位置。 */
function openFullscreen() {
    previewHeight.value = previewRef.value?.offsetHeight ?? 0;
    isFullscreen.value = true;
}

/** 在 Ant 收起下拉并更新 aria-expanded 前取消原生清空，保留控件自己的 Esc 处理。 */
function capturePreviewEscape(event: KeyboardEvent) {
    if (
        !event.isComposing &&
        event.keyCode !== 229 &&
        event.target instanceof HTMLInputElement &&
        event.target.matches('[role="combobox"][aria-expanded="true"]')
    ) {
        event.preventDefault();
    }
}

/** 内层已消费的 Esc 不传给 Modal；直接退出预览时也不清空原生搜索框。 */
function handlePreviewEscape(event: KeyboardEvent) {
    if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) {
        event.stopPropagation();
    } else if (event.target instanceof HTMLInputElement && event.target.type === 'search') {
        event.preventDefault();
    }
}

const source = ref('');
const isExpanded = ref(false);
const codeRef = ref<HTMLElement>();
const { copy, reset, status: copyStatus } = useTextCopy();
const loadFailed = ref(false);
const isFailed = computed(() => loadFailed.value || copyStatus.value === 'failed');
let pending: Promise<string> | undefined;

/** 展开和复制共用源码请求，失败后允许重新加载。 */
function loadSource() {
    pending ??= SOURCES[path]()
        .then((text) => {
            source.value = text;
            return text;
        })
        .catch((error) => {
            pending = undefined;
            throw error;
        });
    return pending;
}
/** 切换源码显隐并清除复制提示，仅在展开时加载源码。 */
async function toggleSource() {
    reset();
    loadFailed.value = false;
    isExpanded.value = !isExpanded.value;
    if (isExpanded.value && !source.value) {
        try {
            await loadSource();
        } catch {
            loadFailed.value = isExpanded.value;
        }
    }
}
/** 按需加载示例源码并复制到剪贴板；写入失败时展开并选中源码，方便手动复制。 */
function handleCopy() {
    loadFailed.value = false;
    void copy(source.value || loadSource, () => {
        isExpanded.value = true;
    });
}
watch(
    copyStatus,
    (status) => {
        const code = codeRef.value;
        if (status === 'manual' && code?.isConnected) {
            code.ownerDocument.getSelection()?.selectAllChildren(code);
        }
    },
    { flush: 'post' },
);
</script>

<template>
    <section :id="scenario.file" class="m-card scenario" tabindex="-1">
        <header class="flex items-center justify-between gap-2">
            <h2 class="m-title">
                <span>{{ String(index + 1).padStart(2, '0') }}</span>{{ getLocalizedTitle(scenario) }}
            </h2>
            <div class="preview-actions flex shrink-0 items-center">
                <a-button
                    v-if="standaloneUrl"
                    type="text"
                    :href="`${standaloneUrl}?preview=${scenario.file}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    :title="t('examples.standalone')"
                    :aria-label="`${t('examples.standalone')} · ${getLocalizedTitle(scenario)}`"
                >
                    <template #icon><prism-icon name="external" size="sm" /></template>
                </a-button>
                <a-button
                    type="text"
                    :title="t('examples.fullscreen')"
                    :aria-label="`${t('examples.fullscreen')} · ${getLocalizedTitle(scenario)}`"
                    aria-haspopup="dialog"
                    @click="openFullscreen"
                >
                    <template #icon><prism-icon name="maximize" size="sm" /></template>
                </a-button>
            </div>
        </header>
        <p>{{ locale === 'en' ? scenario.descriptionEn : scenario.description }}</p>
        <div :style="{ minHeight: isFullscreen ? `${previewHeight}px` : undefined }">
            <teleport :to="previewTargetRef" :disabled="!isFullscreen || !previewTargetRef">
                <div ref="previewRef" class="example-preview" role="group" :aria-label="getLocalizedTitle(scenario)">
                    <component :is="demo" />
                </div>
            </teleport>
        </div>
        <a-modal
            v-model:open="isFullscreen"
            destroy-on-close
            wrap-class-name="prism-example-fullscreen"
            transition-name=""
            width="100%"
            :style="{ top: 0, maxWidth: '100%', margin: 0, padding: 0 }"
            :footer="null"
            :focus-trigger-after-close="false"
            :after-close="restoreFocus"
        >
            <template #title
                ><span ref="previewTitleRef" tabindex="-1">{{ getLocalizedTitle(scenario) }}</span></template
            >
            <div
                ref="previewTargetRef"
                @keydown.esc.capture="capturePreviewEscape"
                @keydown.esc="handlePreviewEscape"
            />
        </a-modal>
        <div class="source-actions">
            <a-button
                size="small"
                type="text"
                :aria-expanded="isExpanded"
                :aria-controls="sourceId"
                @click="toggleSource"
            >
                <template #icon><prism-icon :name="isExpanded ? 'down' : 'right'" size="sm" /></template>
                {{ t(isExpanded ? 'examples.hideSource' : 'examples.showSource') }}
            </a-button>
            <a-button
                size="small"
                :aria-label="`${t('examples.copy')} · ${getLocalizedTitle(scenario)}`"
                :loading="copyStatus === 'pending'"
                @click="handleCopy"
            >
                <template #icon><prism-icon :name="copyStatus === 'copied' ? 'check' : 'copy'" size="sm" /></template>
                <span role="status">{{ t(copyStatus === 'copied' ? 'examples.copied' : 'examples.copy') }}</span>
            </a-button>
        </div>
        <p v-if="copyStatus === 'manual' || isFailed" role="alert">
            {{ t(isFailed ? 'examples.sourceError' : 'examples.manual') }}
        </p>
        <small v-if="isExpanded" class="text-(--m-secondary)">{{ scenario.file }}.vue</small>
        <pre
            v-show="isExpanded"
            :id="sourceId"
            tabindex="0"
            :aria-label="`${scenario.file}.vue`"
        ><code ref="codeRef">{{ source || (isFailed ? '' : t('ui.loading')) }}</code></pre>
    </section>
</template>

<style scoped lang="scss">
.scenario {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    scroll-margin-block-start: var(--example-offset, var(--m-gap));
}

.preview-actions .ant-btn {
    height: var(--m-hit-size);
    width: var(--m-hit-size);
    padding: 0;
    color: var(--m-secondary);
}

:global(.prism-example-fullscreen .ant-modal-content) {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    border-radius: 0;
    padding: clamp(12px, 2vw, 24px);
    overflow-wrap: anywhere;
}

:global(.prism-example-fullscreen .ant-modal-header) {
    padding-inline-end: 40px;
    margin-bottom: var(--m-gap);
}

:global(.prism-example-fullscreen .ant-modal-body) {
    overflow: auto;
    overscroll-behavior: contain;
}

.m-title {
    display: flex;
    gap: 10px;
    align-items: center;

    span {
        flex: none;
        white-space: nowrap;
        padding: 3px 8px;
        font-size: var(--m-font-sm);
        background: var(--m-soft);
        color: var(--m-primary);
        border-radius: var(--m-radius-sm);
    }
}

p,
pre {
    margin: 0;
}

p {
    color: var(--m-secondary);
}

p[role='alert'] {
    color: var(--m-negative);
}

.source-actions,
.example-preview {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
}

.source-actions {
    justify-content: space-between;
}

.example-preview {
    min-height: 96px;
    padding: clamp(12px, 2vw, 24px);
    border: 1px dashed var(--m-outline);
    border-radius: var(--m-radius-lg);

    > :deep(*) {
        min-width: 0;
    }

    > :deep(.ant-tag) {
        margin-inline-end: 0;
    }

    // 已使用 Ant 清空按钮的搜索框不再显示浏览器的第二个清空图标。
    :deep(.ant-input-affix-wrapper:has(.ant-input-clear-icon) input[type='search']::-webkit-search-cancel-button) {
        display: none;
    }

    > :deep(
        :is(.ant-input, .ant-input-affix-wrapper, .ant-input-textarea, .ant-select, .ant-picker, .ant-input-number)
    ) {
        flex: 0 1 24em;

        @media (width <= 600px) {
            flex-basis: 100%;
        }
    }

    > :deep(.ant-spin-nested-loading),
    > :deep(.ant-empty) {
        flex: 1 1 100%;
    }

    > :deep(output) {
        color: var(--m-secondary);
        overflow-wrap: anywhere;
        font-variant-numeric: tabular-nums;
    }
}

pre {
    max-height: min(28em, 55dvh);
    overflow: auto;
    padding: 16px;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-md);
    background: var(--m-bg);
    font-family: var(--m-font-mono);
    font-size: var(--m-font-sm);
    white-space: pre;

    &:focus-visible {
        outline: 2px solid var(--m-primary);
        outline-offset: 2px;
    }
}

@media (width <= 600px) {
    .example-preview {
        padding: 8px;
    }

    .source-actions {
        gap: 4px;
    }

    pre {
        padding: 10px;
    }
}
</style>
