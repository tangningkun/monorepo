<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiConfirmDialog, useI18n } from '@prism/ui';

const { locale } = useI18n();
const open = ref(false);
const failed = ref(false);
const revision = ref(1);

function requestPublish() {
    failed.value = false;
    open.value = true;
}

async function publish(signal: AbortSignal) {
    await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 800);
        signal.addEventListener(
            'abort',
            () => {
                clearTimeout(timer);
                reject(signal.reason);
            },
            { once: true },
        );
    });
    if (!failed.value) {
        throw new Error(locale.value === 'en' ? 'Connection interrupted. Please retry.' : '连接中断，请重试。');
    }
}
</script>

<template>
    <sys-ui-button @click="requestPublish">{{ locale === 'en' ? 'Publish revision' : '发布新版本' }}</sys-ui-button>
    <output>{{ locale === 'en' ? 'Published revision:' : '已发布版本：' }} {{ revision }}</output>
    <sys-ui-confirm-dialog
        v-model:open="open"
        :title="locale === 'en' ? 'Publish changes?' : '发布变更？'"
        :message="locale === 'en' ? 'This replaces the published revision.' : '本次发布将替换线上版本。'"
        :confirm-text="failed ? (locale === 'en' ? 'Retry' : '重试') : locale === 'en' ? 'Publish' : '发布'"
        :confirm-action="publish"
        @confirm-error="failed = true"
        @confirm="revision++"
    />
</template>
