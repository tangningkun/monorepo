<script setup lang="ts">
import { ref, computed } from 'vue';
import { Select as ASelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const CATEGORIES = [
    { value: 0, label: '设计', labelEn: 'Design' },
    { value: 1, label: '开发', labelEn: 'Development' },
    { value: 2, label: '测试', labelEn: 'Testing' },
    { value: 3, label: '归档', labelEn: 'Archived', disabled: true },
];
const selectedIds = ref<number[]>([0]);
const options = computed(() =>
    CATEGORIES.map((option) => ({
        ...option,
        label: locale.value === 'en' ? option.labelEn : option.label,
        keywords: [option.label, option.labelEn, option.value].join(' '),
    })),
);
</script>

<template>
    <a-select
        v-model:value="selectedIds"
        class="w-full"
        :options="options"
        option-filter-prop="keywords"
        show-search
        :aria-label="locale === 'en' ? 'Categories' : '类别'"
        :placeholder="locale === 'en' ? 'Search categories' : '搜索类别'"
        mode="multiple"
        allow-clear
        @input-key-down="($event.isComposing || $event.keyCode === 229) && $event.stopPropagation()"
    />
    <output>{{ locale === 'en' ? 'Selected IDs:' : '已选键值：' }} {{ JSON.stringify(selectedIds) }}</output>
</template>
