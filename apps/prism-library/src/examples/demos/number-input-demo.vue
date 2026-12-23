<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, InputNumber as AInputNumber } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const estimatedHours = ref<number | undefined>(1.5);
const draft = ref(estimatedHours.value);
</script>

<template>
    <a-input-number
        class="w-48"
        :value="draft ?? ''"
        :aria-label="locale === 'en' ? 'Estimated hours' : '预计工时'"
        :min="0"
        :max="24"
        :step="0.5"
        :precision="2"
        placeholder="0–24"
        @update:value="draft = $event == null ? undefined : Number($event)"
        @blur="estimatedHours = draft"
        @press-enter="estimatedHours = draft"
        @step="estimatedHours = draft"
    >
        <template #addonAfter>{{ locale === 'en' ? 'hours' : '小时' }}</template>
    </a-input-number>
    <a-button
        type="text"
        size="small"
        :aria-label="locale === 'en' ? 'Clear number' : '清空数字'"
        @mousedown.prevent
        @click="draft = estimatedHours = undefined"
    >
        <template #icon><prism-icon name="close" size="sm" /></template>
    </a-button>
    <output>{{ locale === 'en' ? 'Committed:' : '已提交：' }} {{ estimatedHours ?? 'null' }}</output>
</template>
