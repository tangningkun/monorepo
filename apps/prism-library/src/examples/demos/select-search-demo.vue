<script setup lang="ts">
import { ref } from 'vue';
import { SysUiSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const formats: Option[] = [
    { value: 'pdf', label: 'PDF 文档', labelEn: 'PDF document' },
    { value: 'csv', label: 'CSV 表格', labelEn: 'CSV spreadsheet' },
    { value: 'png', label: 'PNG 图片', labelEn: 'PNG image' },
];
const { locale } = useI18n();
const query = ref('');
const format = ref<OptionKey | null>(null);
</script>

<template>
    <sys-ui-select
        v-model="format"
        searchable
        :options="formats"
        :aria-label="locale === 'en' ? 'Export format' : '导出格式'"
        :placeholder="locale === 'en' ? 'Search formats' : '搜索格式'"
        @search="query = $event"
        @open-change="query = ''"
    >
        <template #empty>
            {{
                locale === 'en'
                    ? `No match for “${query}”. Try PDF, CSV or PNG.`
                    : `没有匹配“${query}”的格式，请试试 PDF、CSV 或 PNG。`
            }}
        </template>
    </sys-ui-select>
    <output v-if="format">{{ locale === 'en' ? 'File name:' : '文件名：' }} report.{{ format }}</output>
</template>
