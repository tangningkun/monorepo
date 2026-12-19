<script setup lang="ts">
import { ref } from 'vue';
import { SysUiCascader, useI18n, type Option, type OptionKey } from '@prism/ui';

const sessions: Option[] = [
    { value: 'am', label: '上午', labelEn: 'Morning' },
    { value: 'pm', label: '下午', labelEn: 'Afternoon' },
];
const days: Option[] = [
    { value: 'sat', label: '周六', labelEn: 'Saturday', children: sessions },
    { value: 'sun', label: '周日', labelEn: 'Sunday', children: sessions },
];
const { locale } = useI18n();
const shifts = ref<OptionKey[][]>([['sat', 'am']]);
</script>

<template>
    <sys-ui-cascader
        v-model="shifts"
        :options="days"
        :aria-label="locale === 'en' ? 'Volunteer shifts' : '志愿者班次'"
        multiple
        clearable
    />
    <output>{{ locale === 'en' ? 'Shifts:' : '已选班次：' }} {{ shifts.length }} · {{ JSON.stringify(shifts) }}</output>
</template>
