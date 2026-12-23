<script setup lang="ts">
import { ref } from 'vue';
import { Cascader as ACascader } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const sessions = [
    { value: 'am', label: '上午', labelEn: 'Morning' },
    { value: 'pm', label: '下午', labelEn: 'Afternoon' },
];
const days = [
    { value: 'sat', label: '周六', labelEn: 'Saturday', children: sessions },
    { value: 'sun', label: '周日', labelEn: 'Sunday', children: sessions },
];
const shifts = ref<string[][]>([['sat', 'am']]);
</script>

<template>
    <a-cascader
        v-model:value="shifts"
        class="w-full"
        :field-names="{ label: locale === 'en' ? 'labelEn' : 'label' }"
        :options="days"
        :aria-label="locale === 'en' ? 'Volunteer shifts' : '志愿者班次'"
        multiple
        :show-checked-strategy="ACascader.SHOW_CHILD"
        allow-clear
    />
    <output>{{ locale === 'en' ? 'Shifts:' : '已选班次：' }} {{ shifts.length }} · {{ JSON.stringify(shifts) }}</output>
</template>
