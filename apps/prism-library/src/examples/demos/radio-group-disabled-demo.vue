<script setup lang="ts">
import { ref } from 'vue';
import { Radio as ARadio, RadioGroup as ARadioGroup } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择汇总周期选项的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const frequency = ref('day');
</script>

<template>
    <a-radio-group
        v-model:value="frequency"
        :aria-label="label('汇总周期', 'Summary frequency')"
        class="flex! flex-col gap-2"
    >
        <a-radio value="day">{{ label('每天', 'Daily') }}</a-radio>
        <a-radio value="week" disabled>{{ label('每周（暂停）', 'Weekly (paused)') }}</a-radio>
        <a-radio value="month">{{ label('每月', 'Monthly') }}</a-radio>
    </a-radio-group>
</template>
