<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button as AButton, Progress as AProgress } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const progress = ref(0);
const running = ref(false);
let timer: ReturnType<typeof setInterval>;

/** 停止导入计时并保留当前进度，便于稍后继续。 */
function pause() {
    clearInterval(timer);
    running.value = false;
}

/** 继续暂停的进度，完成后重新开始则从零计数；达到 100% 自动停止计时。 */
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
    <a-button v-if="running" @click="pause">{{ locale === 'en' ? 'Pause' : '暂停' }}</a-button>
    <a-button v-else @click="start">
        <template v-if="progress > 0 && progress < 100">{{ locale === 'en' ? 'Resume' : '继续' }}</template>
        <template v-else>{{ locale === 'en' ? 'Import records' : '导入记录' }}</template>
    </a-button>
    <output v-if="!running">{{ locale === 'en' ? 'Imported:' : '已导入：' }} {{ progress }}%</output>
    <div v-if="running" class="flex items-center gap-2" role="status">
        <a-progress type="circle" :size="56" :percent="progress" />
        {{ locale === 'en' ? 'Importing…' : '导入中…' }}
    </div>
</template>
