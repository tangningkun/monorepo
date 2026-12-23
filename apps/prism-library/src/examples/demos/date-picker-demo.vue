<script setup lang="ts">
import { ref } from 'vue';
import { RangePicker as ARangePicker, Button as AButton } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';
import { localDay } from '@prism/utils';

const { locale } = useI18n();

const period = ref<[string, string]>();
const open = useOverlayOpen();
const start = ref<string>();
/** 用本地今天补齐区间并排序；没有起点时仅选中今天。 */
function pickToday() {
    const today = localDay(new Date());
    const first = start.value ?? today;
    period.value = first <= today ? [first, today] : [today, first];
    open.value = false;
}
</script>

<template>
    <a-range-picker
        v-model:value="period"
        v-model:open="open"
        class="w-full"
        value-format="YYYY-MM-DD"
        allow-clear
        @keydown.esc="open && $event.stopPropagation()"
        @calendar-change="(_, dates) => (start = dates[0] || undefined)"
        @open-change="start = undefined"
    >
        <template #renderExtraFooter>
            <a-button type="text" size="small" @click="pickToday">
                {{ locale === 'en' ? 'Pick today' : '选择今天' }}
            </a-button>
        </template>
    </a-range-picker>
    <output>{{ locale === 'en' ? 'Range:' : '日期区间：' }} {{ JSON.stringify(period) }}</output>
</template>
