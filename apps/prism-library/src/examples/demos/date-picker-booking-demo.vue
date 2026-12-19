<script setup lang="ts">
import { ref } from 'vue';
import { SysUiDatePicker, useI18n } from '@prism/ui';

const { locale } = useI18n();
const appointment = ref<string | null>(null);
const now = new Date();

function localDate(offset: number) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

const firstDay = localDate(0);
const lastDay = localDate(13);
</script>

<template>
    <sys-ui-date-picker
        v-model="appointment"
        :min="firstDay"
        :max="lastDay"
        :aria-label="locale === 'en' ? 'Appointment date' : '预约日期'"
        :placeholder="locale === 'en' ? 'Book an appointment' : '选择预约日期'"
        clearable
    />
    <output>{{ locale === 'en' ? 'Available:' : '可预约：' }} {{ firstDay }} – {{ lastDay }}</output>
</template>
