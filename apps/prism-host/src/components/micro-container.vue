<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue';
import { useI18n, useLocalizedTitle } from '@prism/ui';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { accessibleSources, currentTarget, denied, discovery, isDiscovered, isDiscovering, sources } from '@/modules';
import { matchesPath } from '@/modules/registry';
import { homePage } from '@/router/home';
import { useMicroAppStore } from '@/stores/micro-app';

const MODULE_LOAD_WARNING_DELAY_MS = 10_000;

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const route = useRoute();
const { status } = useMicroAppStore();
const currentModule = computed(() => currentTarget(route));
const forbidden = computed(() => denied(route.path));
const isKnownPath = computed(() => sources.some((item) => matchesPath(item.basePath, route.path)));
const moduleStatus = computed(() => currentModule.value && status.get(currentModule.value.name));
const offlineReport = computed(() => {
    if (import.meta.env.DEV) {
        const source = accessibleSources.value.find((item) => matchesPath(item.basePath, route.path));
        const report = source && discovery.reports.value.get(source.name);
        return report?.state !== 'online' ? report : undefined;
    }
    return undefined;
});
const isDevelopment = import.meta.env.DEV;
const isLoadingDelayed = ref(false);
watch(
    [currentModule, moduleStatus],
    (_, __, onCleanup) => {
        isLoadingDelayed.value = false;
        if (currentModule.value && moduleStatus.value !== 'ready' && moduleStatus.value !== 'error') {
            const delayTimer = window.setTimeout(() => {
                isLoadingDelayed.value = true;
            }, MODULE_LOAD_WARNING_DELAY_MS);
            onCleanup(() => window.clearTimeout(delayTimer));
        }
    },
    { immediate: true },
);

/** 模块加载失败或等待过久时，重新加载整个宿主页面以重试。 */
function reloadPage() {
    window.location.reload();
}
</script>

<template>
    <section v-if="!currentModule || moduleStatus !== 'ready'" class="host-message text-center" role="status">
        <template v-if="forbidden">
            <h2>{{ t('module.denied') }}</h2>
            <p>{{ t('module.choosePage') }}</p>
        </template>
        <template v-else-if="!isDiscovered && isKnownPath">{{ t('module.discovering') }}</template>
        <template v-else-if="!currentModule && isKnownPath">
            <h2>{{ t('module.offline') }}</h2>
            <p v-if="offlineReport">
                <span v-if="offlineReport.httpStatus">HTTP {{ offlineReport.httpStatus }} · </span>
                {{ t(`diagnostics.reason.${offlineReport.state}`) }}
            </p>
            <p>{{ t('module.reconnect') }}</p>
            <a-button class="m-button" type="primary" :disabled="isDiscovering" @click="discovery.refresh()">
                {{ t(isDiscovering ? 'module.discovering' : 'module.detect') }}
            </a-button>
        </template>
        <template v-else-if="!currentModule">
            <h2>{{ t('module.notFound') }}</h2>
            <p>{{ t('module.unavailable') }}</p>
        </template>
        <template v-else-if="moduleStatus === 'error' || isLoadingDelayed">
            <h2>
                {{
                    t(isLoadingDelayed ? 'module.delayed' : 'module.error', { name: getLocalizedTitle(currentModule) })
                }}
            </h2>
            <p>{{ t(isDevelopment && moduleStatus === 'error' ? 'diagnostics.runtime' : 'module.check') }}</p>
            <a-button class="m-button" type="primary" @click="reloadPage">{{ t('module.retry') }}</a-button>
        </template>
        <template v-else>{{ t('module.progress', { name: getLocalizedTitle(currentModule) }) }}</template>
        <div v-if="isDiscovered && (!currentModule || moduleStatus === 'error' || isLoadingDelayed)">
            <router-link class="m-button" :to="homePage.path">{{ t('module.home') }}</router-link>
        </div>
    </section>
</template>

<style scoped lang="scss">
.host-message {
    padding: 12vh 16px;
    color: var(--m-secondary);

    .m-button {
        margin: 4px;
    }
}
</style>
