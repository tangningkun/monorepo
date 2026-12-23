<script setup lang="ts">
import { ref } from 'vue';
import { DatePicker as ADatePicker } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();

const open = useOverlayOpen();
const selected = ref<string>();
const deadlines = [5, 20];
</script>

<template>
    <a-date-picker
        v-model:value="selected"
        v-model:open="open"
        class="w-full"
        value-format="YYYY-MM-DD"
        :aria-label="locale === 'en' ? 'Expense calendar' : '报销日历'"
        :placeholder="locale === 'en' ? 'Check a date' : '查看日期'"
        allow-clear
        @keydown.esc="open && $event.stopPropagation()"
    >
        <template #dateRender="{ current }">
            <span class="ant-picker-cell-inner" :class="{ deadline: deadlines.includes(current.date()) }">{{
                current.date()
            }}</span>
        </template>
        <template #renderExtraFooter>
            <small>{{
                locale === 'en' ? '• Expense deadlines: 5th and 20th' : '• 报销截止日：每月 5 日和 20 日'
            }}</small>
        </template>
    </a-date-picker>
    <output v-if="selected">
        <template v-if="deadlines.includes(Number(selected.slice(-2)))">{{
            locale === 'en' ? 'Submit expenses today' : '当日截止报销'
        }}</template>
        <template v-else>{{ locale === 'en' ? 'No deadline on this date' : '当日无截止事项' }}</template>
    </output>
</template>

<style scoped lang="scss">
.deadline {
    position: relative;
    font-weight: bold;
}

.deadline::after {
    content: '';
    position: absolute;
    inset: auto 0 -3px;
    width: 4px;
    height: 4px;
    margin: auto;
    border-radius: 50%;
    background: currentcolor;
}
</style>
