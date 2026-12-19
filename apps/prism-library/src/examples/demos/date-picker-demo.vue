<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiDatePicker, useI18n, type DateValue } from '@prism/ui';

const { locale } = useI18n();
const period = ref<DateValue>(null);
</script>

<template>
    <sys-ui-date-picker v-model="period" range clearable>
        <template #footer="{ today, select }">
            <sys-ui-button variant="text" size="sm" @click="select(today)">
                {{ locale === 'en' ? 'Pick today' : '选择今天' }}
            </sys-ui-button>
        </template>
    </sys-ui-date-picker>
    <output>{{ locale === 'en' ? 'Range:' : '日期区间：' }} {{ JSON.stringify(period) }}</output>
</template>
