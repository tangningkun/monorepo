<script setup lang="ts">
import { ref } from 'vue';
import { Input as AInput } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const MAX_QUERY_LENGTH = 30;
const { locale } = useI18n();
const searchQuery = ref('Prism');
const submittedQuery = ref('');

/** 输入法回车仅确认候选词；普通回车才提交去除首尾空白的项目名。 */
function handleSearch(event: KeyboardEvent) {
    if (!event.isComposing && event.keyCode !== 229) {
        submittedQuery.value = searchQuery.value.trim();
    }
}

/** 清空图标、键盘删除和原生搜索框清空都重置上次搜索。 */
function handleChange(value: string) {
    searchQuery.value = value;
    if (!value) {
        submittedQuery.value = '';
    }
}
</script>

<template>
    <a-input
        :value="searchQuery"
        type="search"
        allow-clear
        :maxlength="MAX_QUERY_LENGTH"
        :aria-label="locale === 'en' ? 'Project name' : '项目名称'"
        :placeholder="locale === 'en' ? 'Search projects' : '搜索项目'"
        @press-enter="handleSearch"
        @update:value="handleChange"
    >
        <template #prefix><prism-icon name="search" size="sm" /></template>
        <template #suffix>{{ searchQuery.length }}/{{ MAX_QUERY_LENGTH }}</template>
    </a-input>
    <output>{{ locale === 'en' ? 'Last search:' : '上次搜索：' }} {{ submittedQuery || '—' }}</output>
</template>
