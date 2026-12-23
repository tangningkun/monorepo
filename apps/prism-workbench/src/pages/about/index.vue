<script setup lang="ts">
import { useMicro } from '@prism/micro';
import { version } from 'vue';
import { useI18n } from '@prism/ui';

const { t } = useI18n();

const { host, basePath } = useMicro();
</script>

<template>
    <section class="m-card workbench-panel">
        <h2 class="m-title">{{ t('runtime.title') }}</h2>
        <dl>
            <dt>{{ t('runtime.mode') }}</dt>
            <dd>{{ t(host ? 'runtime.embedded' : 'runtime.standalone') }}</dd>
            <dt>{{ t('runtime.base') }}</dt>
            <dd>
                <code>{{ basePath }}</code>
            </dd>
            <dt>{{ t('runtime.route') }}</dt>
            <dd>
                <code>{{ $route.fullPath }}</code>
            </dd>
            <dt>{{ t('runtime.vue') }}</dt>
            <dd>{{ version }}</dd>
        </dl>
    </section>
</template>

<style scoped lang="scss">
.workbench-panel dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 18px;
}

.workbench-panel dd {
    margin-left: 16px;
    font-weight: var(--m-weight-semibold);
}
</style>
