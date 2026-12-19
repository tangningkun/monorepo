<script setup lang="ts">
import { defineAsyncComponent, nextTick, onBeforeUnmount, onDeactivated, ref, useId, type Component } from 'vue';
import { SysUiButton, SysUiIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import type { Scenario } from './gallery';

const props = defineProps<{ scenario: Scenario; index: number }>();
const { t, locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const sourceId = useId();
// 预览和可复制源码均来自同一份 SFC；只请求当前组件的场景，展开时再取源码。
const DEMOS = import.meta.glob<Component>('./demos/*-demo.vue', { import: 'default' });
const SOURCES = import.meta.glob<string>('./demos/*-demo.vue', { query: '?raw', import: 'default' });
const path = `./demos/${props.scenario.file}.vue`;
const demo = defineAsyncComponent(DEMOS[path]);
const source = ref('');
const isExpanded = ref(false);
const isFailed = ref(false);
const codeRef = ref<HTMLElement>();
const copyStatus = ref<'copied' | 'manual'>();
let feedbackTimer: ReturnType<typeof setTimeout> | undefined;
let pending: Promise<string> | undefined;
function resetFeedback() {
    clearTimeout(feedbackTimer);
    copyStatus.value = undefined;
}
async function loadSource() {
    isFailed.value = false;
    try {
        pending ??= SOURCES[path]();
        source.value = await pending;
        return true;
    } catch {
        pending = undefined;
        isFailed.value = true;
        return false;
    }
}
function toggleSource() {
    isExpanded.value = !isExpanded.value;
    resetFeedback();
    if (isExpanded.value) {
        void loadSource();
    }
}
async function handleCopy() {
    resetFeedback();
    if (!source.value && !(await loadSource())) {
        return;
    }
    try {
        await navigator.clipboard.writeText(source.value);
        copyStatus.value = 'copied';
        feedbackTimer = setTimeout(resetFeedback, 2000);
    } catch {
        isExpanded.value = true;
        copyStatus.value = 'manual';
        await nextTick();
        const code = codeRef.value;
        if (code?.isConnected) {
            code.ownerDocument.getSelection()?.selectAllChildren(code);
        }
    }
}
onDeactivated(resetFeedback);
onBeforeUnmount(resetFeedback);
</script>

<template>
    <section :id="scenario.file" class="m-card scenario" tabindex="-1">
        <h2 class="m-title">
            <span>{{ String(index + 1).padStart(2, '0') }}</span>{{ getLocalizedTitle(scenario) }}
        </h2>
        <p>{{ locale === 'en' ? scenario.descriptionEn : scenario.description }}</p>
        <div class="example-preview" role="group" :aria-label="getLocalizedTitle(scenario)">
            <component :is="demo" />
        </div>
        <div class="source-actions">
            <sys-ui-button
                size="sm"
                variant="text"
                :aria-expanded="isExpanded"
                :aria-controls="sourceId"
                @click="toggleSource"
            >
                <template #icon><sys-ui-icon :name="isExpanded ? 'down' : 'right'" size="sm" /></template>
                {{ t(isExpanded ? 'examples.hideSource' : 'examples.showSource') }}
            </sys-ui-button>
            <sys-ui-button size="sm" @click="handleCopy">
                <template #icon><sys-ui-icon :name="copyStatus === 'copied' ? 'check' : 'copy'" size="sm" /></template>
                <span role="status">{{ t(copyStatus === 'copied' ? 'examples.copied' : 'examples.copy') }}</span>
            </sys-ui-button>
        </div>
        <p v-if="copyStatus === 'manual' || isFailed" role="alert">
            {{ t(isFailed ? 'examples.sourceError' : 'examples.manual') }}
        </p>
        <pre
            v-show="isExpanded"
            :id="sourceId"
            tabindex="0"
            :aria-label="`${scenario.file}.vue`"
        ><code ref="codeRef">{{ source || (isFailed?'':t('ui.loading')) }}</code></pre>
    </section>
</template>

<style scoped lang="scss">
.scenario {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    scroll-margin-block-start: 5em;
}

.m-title {
    display: flex;
    gap: 10px;
    align-items: center;

    span {
        display: inline-grid;
        place-items: center;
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
        max-width: 100%;
        min-width: 0;
    }

    > :deep(.sys-ui-field) {
        flex: 0 1 24em;
    }

    > :deep(.sys-ui-loading),
    > :deep(.sys-ui-empty) {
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

    .example-preview > :deep(.sys-ui-field) {
        flex-basis: 100%;
    }

    .source-actions {
        gap: 4px;
    }

    pre {
        padding: 10px;
    }
}
</style>
