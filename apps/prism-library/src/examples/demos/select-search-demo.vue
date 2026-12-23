<script setup lang="ts">
import { filterOptions } from '@prism/utils';
import { ref, computed } from 'vue';
import { Select as ASelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const formats = [
    { value: 'pdf', label: 'PDF 文档', labelEn: 'PDF document' },
    { value: 'csv', label: 'CSV 表格', labelEn: 'CSV spreadsheet' },
    { value: 'png', label: 'PNG 图片', labelEn: 'PNG image' },
];
const query = ref('');
const format = ref<string>();
const options = computed(() =>
    filterOptions(formats, query.value).map((option) => ({
        ...option,
        label: locale.value === 'en' ? option.labelEn : option.label,
    })),
);

/** 键盘输入或粘贴会先搜索再展开，只在收起时清空本轮筛选。 */
function handleOpenChange(open: boolean) {
    if (!open) {
        query.value = '';
    }
}
</script>

<template>
    <a-select
        v-model:value="format"
        class="w-full"
        :options="options"
        :filter-option="false"
        show-search
        :aria-label="locale === 'en' ? 'Export format' : '导出格式'"
        :placeholder="locale === 'en' ? 'Search formats' : '搜索格式'"
        @input-key-down="($event.isComposing || $event.keyCode === 229) && $event.stopPropagation()"
        @search="query = $event"
        @dropdown-visible-change="handleOpenChange"
    >
        <template #notFoundContent>
            <span class="wrap-anywhere">{{
                locale === 'en'
                    ? `No match for “${query}”. Try PDF, CSV or PNG.`
                    : `没有匹配“${query}”的格式，请试试 PDF、CSV 或 PNG。`
            }}</span>
        </template>
    </a-select>
    <output v-if="format">{{ locale === 'en' ? 'File name:' : '文件名：' }} report.{{ format }}</output>
</template>
