<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, ref } from 'vue';
import { Button as AButton, Progress as AProgress } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 返回当前语言的批次状态和操作名称。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const TOTAL_BATCHES = 5;
const BATCH_DURATION_MS = 650;
const completedCount = ref(0);
const phase = ref<'idle' | 'running' | 'paused' | 'failed' | 'done'>('idle');
const percent = computed(() => (completedCount.value / TOTAL_BATCHES) * 100);
const labels = computed(() => ({
    idle: { feedback: getLabel('未开始', 'Not started'), action: getLabel('开始导出', 'Start export') },
    running: { feedback: getLabel('导出中', 'Exporting'), action: getLabel('暂停导出', 'Pause export') },
    paused: { feedback: getLabel('已暂停', 'Paused'), action: getLabel('继续导出', 'Resume export') },
    failed: { feedback: getLabel('第三批导出失败', 'Batch 3 failed'), action: getLabel('重试第三批', 'Retry batch 3') },
    done: { feedback: getLabel('导出完成', 'Export complete'), action: getLabel('重新导出', 'Export again') },
}));
let timer: ReturnType<typeof setTimeout>;
let hasFailed = false;

/** 每次只模拟一批本地处理，第三批首次失败即停止；成功才推进已完成批数。 */
function processBatch() {
    timer = setTimeout(() => {
        if (completedCount.value === 2 && !hasFailed) {
            hasFailed = true;
            phase.value = 'failed';
            return;
        }
        completedCount.value++;
        if (completedCount.value === TOTAL_BATCHES) {
            phase.value = 'done';
        } else {
            processBatch();
        }
    }, BATCH_DURATION_MS);
}

/** 暂停、缓存停用或卸载时取消未完成的批次，保留检查点和已有失败信息。 */
function pauseExport() {
    if (phase.value === 'running') {
        clearTimeout(timer);
        phase.value = 'paused';
    }
}

/** 运行时可暂停，重试或继续从上个检查点开始，只有重新导出才重置进度。 */
function handleExport() {
    if (phase.value === 'running') {
        pauseExport();
        return;
    }
    if (phase.value === 'done') {
        completedCount.value = 0;
        hasFailed = false;
    }
    phase.value = 'running';
    processBatch();
}

onDeactivated(pauseExport);
onBeforeUnmount(pauseExport);
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-2">
        <output class="flex flex-wrap justify-between gap-2 tabular-nums">
            <strong :class="{ 'text-(--m-negative)': phase === 'failed' }">{{ labels[phase].feedback }}</strong>
            <span
                >{{ getLabel('已完成批次', 'Batches completed') }} · {{ completedCount }} / {{ TOTAL_BATCHES }} ·
                {{ percent }}%</span
            >
        </output>
        <a-progress
            class="m-0! motion-reduce:**:transition-none! motion-reduce:[&_.ant-progress-bg::before]:animate-none!"
            :percent="percent"
            :aria-label="getLabel('订单导出进度', 'Order export progress')"
            :aria-valuenow="percent"
            :status="phase === 'failed' ? 'exception' : phase === 'running' ? 'active' : undefined"
            :show-info="false"
        />
        <a-button class="justify-self-start" type="primary" @click="handleExport">{{ labels[phase].action }}</a-button>
    </div>
</template>
