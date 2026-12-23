<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RangePicker as ARangePicker, Button as AButton } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';
import { localDay, moveDay } from '@prism/utils';

const { locale } = useI18n();

const period = ref<[string, string]>();
const open = useOverlayOpen();
const start = ref<string>();
/** 打开时从空草稿开始，避免新起日和上次结束日被 Ant 提前组成已提交区间。 */
const pickerValue = computed(() => (open.value ? undefined : period.value));
watch(open, () => {
    start.value = undefined;
});

/** 只接收确认后的完整区间；清空时恢复未选择状态。 */
function changePeriod(_: unknown, [first, last]: [string, string]) {
    period.value = first && last ? [first, last] : undefined;
}

/** 从已选起点或本地今天开始，选中包含首尾两天的七天区间。 */
function chooseWeek() {
    const first = start.value ?? localDay(new Date());
    period.value = [first, moveDay(first, 6)];
    open.value = false;
}
</script>

<template>
    <a-range-picker
        v-model:open="open"
        :value="pickerValue"
        class="w-full"
        value-format="YYYY-MM-DD"
        allow-clear
        :aria-label="locale === 'en' ? 'Reporting period' : '报表周期'"
        :placeholder="locale === 'en' ? ['Start date', 'End date'] : ['开始日期', '结束日期']"
        @keydown.esc="open && $event.stopPropagation()"
        @change="changePeriod"
        @calendar-change="(_, dates) => (start = dates[0] || undefined)"
    >
        <template #renderExtraFooter>
            <div class="flex flex-wrap items-center justify-between gap-2">
                <a-button size="small" :disabled="!!start && start > '9999-12-25'" @click="chooseWeek">
                    <template v-if="start">{{ locale === 'en' ? '7 days from start' : '从起点算 7 天' }}</template>
                    <template v-else>{{ locale === 'en' ? '7 days from today' : '从今天算 7 天' }}</template>
                </a-button>
                <a-button size="small" type="text" @click="open = false">{{
                    locale === 'en' ? 'Cancel' : '取消'
                }}</a-button>
            </div>
        </template>
    </a-range-picker>
    <output v-if="period">{{ period[0] }} – {{ period[1] }}</output>
</template>
