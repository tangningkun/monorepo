<script setup lang="ts">
import { ref } from 'vue';
import { SysUiDatePicker, useI18n } from '@prism/ui';

const { locale } = useI18n();
const selected = ref<string | null>(null);
const deadlines = [5, 20];
</script>

<template>
    <sys-ui-date-picker
        v-model="selected"
        :aria-label="locale === 'en' ? 'Expense calendar' : '报销日历'"
        :placeholder="locale === 'en' ? 'Check a date' : '查看日期'"
        clearable
    >
        <template #day="{ day }">
            <span :class="{ deadline: deadlines.includes(day) }">{{ day }}</span>
        </template>
        <template #footer>
            <small>{{
                locale === 'en' ? '• Expense deadlines: 5th and 20th' : '• 报销截止日：每月 5 日和 20 日'
            }}</small>
        </template>
    </sys-ui-date-picker>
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
