<script setup lang="ts">
import { ref } from 'vue';
import { SysUiNumberInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const estimatedHours = ref<number | null>(1.5);
</script>

<template>
    <sys-ui-number-input
        v-model="estimatedHours"
        :aria-label="locale === 'en' ? 'Estimated hours' : '预计工时'"
        :min="0"
        :max="24"
        :step="0.5"
        :precision="2"
        placeholder="0–24"
        clearable
    >
        <template #suffix>{{ locale === 'en' ? 'hours' : '小时' }}</template>
    </sys-ui-number-input>
    <output>{{ locale === 'en' ? 'Committed:' : '已提交：' }} {{ estimatedHours ?? 'null' }}</output>
</template>
