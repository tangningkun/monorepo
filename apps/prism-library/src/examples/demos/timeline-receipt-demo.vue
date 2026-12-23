<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Timeline as ATimeline, TimelineItem as ATimelineItem } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 返回当前语言的投递记录和回执操作文案。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const receipt = ref<'unknown' | 'failed' | 'delivered'>('unknown');

/** 结果未知时仅查询原始回执；本例查询确认失败后才能重发，送达后可重置演示。 */
function handleReceiptAction() {
    if (receipt.value === 'unknown') {
        receipt.value = 'failed';
    } else if (receipt.value === 'failed') {
        receipt.value = 'delivered';
    } else {
        receipt.value = 'unknown';
    }
}
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3 pt-2 wrap-anywhere">
        <a-timeline :pending="receipt === 'unknown' ? getLabel('等待查询回执', 'Awaiting receipt check') : false">
            <template #pendingDot><strong aria-hidden="true">?</strong></template>
            <a-timeline-item
                ><time>10:00</time> · {{ getLabel('发出对账通知', 'Statement notice sent') }}</a-timeline-item
            >
            <a-timeline-item color="gray"
                ><time>10:02</time> · {{ getLabel('回执超时', 'Receipt timed out') }}</a-timeline-item
            >
            <a-timeline-item v-if="receipt !== 'unknown'" color="red">
                <time>10:03</time> · {{ getLabel('首次投递失败：通道繁忙', 'First attempt failed: channel busy') }}
            </a-timeline-item>
            <a-timeline-item v-if="receipt === 'delivered'" color="green">
                <time>10:05</time> · {{ getLabel('重试送达', 'Delivered on retry') }}
            </a-timeline-item>
        </a-timeline>
        <div class="flex flex-wrap items-center gap-3">
            <output>
                MSG-928 ·
                <template v-if="receipt === 'unknown'">{{ getLabel('结果未知', 'Outcome unknown') }}</template>
                <template v-else-if="receipt === 'failed'">{{ getLabel('已确认失败', 'Failure confirmed') }}</template>
                <template v-else>{{ getLabel('投递完成', 'Delivered') }}</template>
            </output>
            <a-button :type="receipt === 'delivered' ? 'default' : 'primary'" @click="handleReceiptAction">
                <template v-if="receipt === 'unknown'">{{ getLabel('查询结果', 'Check result') }}</template>
                <template v-else-if="receipt === 'failed'">{{ getLabel('重试投递', 'Retry delivery') }}</template>
                <template v-else>{{ getLabel('重新演示', 'Start over') }}</template>
            </a-button>
        </div>
    </div>
</template>
