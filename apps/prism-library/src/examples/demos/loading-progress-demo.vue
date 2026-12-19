<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { SysUiButton, SysUiLoading, useI18n } from '@prism/ui';

const { locale } = useI18n();
const progress = ref(0);
const running = ref(false);
let timer: ReturnType<typeof setInterval>;

function pause() {
    clearInterval(timer);
    running.value = false;
}

function start() {
    if (progress.value === 100) {
        progress.value = 0;
    }
    running.value = true;
    timer = setInterval(() => {
        progress.value += 10;
        if (progress.value === 100) {
            pause();
        }
    }, 400);
}

onBeforeUnmount(pause);
</script>

<template>
    <sys-ui-button v-if="running" @click="pause">{{ locale === 'en' ? 'Pause' : '暂停' }}</sys-ui-button>
    <sys-ui-button v-else @click="start">
        <template v-if="progress > 0 && progress < 100">{{ locale === 'en' ? 'Resume' : '继续' }}</template>
        <template v-else>{{ locale === 'en' ? 'Import records' : '导入记录' }}</template>
    </sys-ui-button>
    <output v-if="!running">{{ locale === 'en' ? 'Imported:' : '已导入：' }} {{ progress }}%</output>
    <sys-ui-loading :active="running" :text="locale === 'en' ? 'Importing…' : '导入中…'">
        <template #indicator
            ><strong>{{ progress }}%</strong></template
        >
    </sys-ui-loading>
</template>
