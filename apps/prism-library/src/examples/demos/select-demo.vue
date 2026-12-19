<script setup lang="ts">
import { ref } from 'vue';
import { SysUiSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const CATEGORIES: Option[] = [
    { value: 0, label: '设计', labelEn: 'Design' },
    { value: 1, label: '开发', labelEn: 'Development' },
    { value: 2, label: '测试', labelEn: 'Testing' },
    { value: 3, label: '归档', labelEn: 'Archived', disabled: true },
];
const { locale } = useI18n();
const selectedIds = ref<OptionKey[]>([0]);
</script>

<template>
    <sys-ui-select
        v-model="selectedIds"
        :options="CATEGORIES"
        :aria-label="locale === 'en' ? 'Categories' : '类别'"
        :placeholder="locale === 'en' ? 'Search categories' : '搜索类别'"
        multiple
        searchable
        clearable
    />
    <output>{{ locale === 'en' ? 'Selected IDs:' : '已选键值：' }} {{ JSON.stringify(selectedIds) }}</output>
</template>
