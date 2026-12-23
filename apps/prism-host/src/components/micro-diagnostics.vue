<script setup lang="ts">
import { computed } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { useI18n, useLocalizedTitle } from '@prism/ui';
import { accessibleSources, discovery, isDiscovering, modules, sources } from '@/modules';
import { useMicroAppStore } from '@/stores/micro-app';

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const { status } = useMicroAppStore();
const mountLabels = {
    ready: 'shell.mounted',
    loading: 'shell.loading',
    error: 'shell.failed',
    idle: 'diagnostics.idle',
};
const entries = computed(() =>
    accessibleSources.value.map(({ name, entry }) => {
        const module = modules.value.find((item) => item.name === name);
        const report = discovery.reports.value.get(name);
        return { name, entry, title: module && getLocalizedTitle(module), report, mount: status.get(name) ?? 'idle' };
    }),
);
</script>

<template>
    <div class="diagnostics grid grid-cols-1 gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <span>{{ t('diagnostics.summary') }}</span>
            <a-button v-if="entries.length" :loading="isDiscovering" @click="discovery.refresh()">
                {{ t('module.detect') }}
            </a-button>
        </div>
        <p v-if="!entries.length">{{ t(sources.length ? 'module.noPages' : 'module.disabled') }}</p>
        <section v-for="{ name, title, entry, report, mount } in entries" :key="name" :aria-label="name">
            <header class="flex flex-wrap items-center gap-x-2">
                <strong>{{ title || name }}</strong><code v-if="title">{{ name }}</code>
            </header>
            <code>{{ entry }}</code>
            <div v-if="report" class="flex flex-wrap gap-x-4 gap-y-1">
                <span>{{ t('diagnostics.version') }}: {{ report.version ?? '—' }}</span>
                <span>{{ t('diagnostics.duration') }}: {{ report.elapsedMs }} ms</span>
                <span>{{ t('diagnostics.mount') }}: {{ t(mountLabels[mount]) }}</span>
            </div>
            <div :class="{ failed: report && report.state !== 'online' }">
                {{ t('diagnostics.probe') }} · <span v-if="report?.httpStatus">HTTP {{ report.httpStatus }} · </span>
                {{ report ? t(`diagnostics.reason.${report.state}`) : t('module.discovering') }}
            </div>
            <div v-if="mount === 'error' && report?.state === 'online'" class="failed">
                {{ t('diagnostics.runtime') }}
            </div>
        </section>
    </div>
</template>

<style scoped lang="scss">
.diagnostics {
    color: var(--m-secondary);
    overflow-wrap: anywhere;

    section {
        padding: 12px;
        background: var(--m-bg);
        border: 1px solid var(--m-line);
        border-radius: var(--m-radius-md);
    }

    strong {
        color: var(--m-text);
    }

    code {
        font-size: var(--m-font-sm);
    }

    .failed {
        color: var(--m-negative);
    }
}
</style>
