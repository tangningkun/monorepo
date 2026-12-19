<script setup lang="ts">
import { ref } from 'vue';
import { SysUiIcon, SysUiInput, useI18n } from '@prism/ui';

const MAX_QUERY_LENGTH = 30;
const { locale } = useI18n();
const searchQuery = ref('Prism');
const submittedQuery = ref('');
</script>

<template>
    <sys-ui-input
        v-model="searchQuery"
        type="search"
        clearable
        :max-length="MAX_QUERY_LENGTH"
        :aria-label="locale === 'en' ? 'Project name' : '项目名称'"
        :placeholder="locale === 'en' ? 'Search projects' : '搜索项目'"
        @enter="submittedQuery = searchQuery.trim()"
        @clear="submittedQuery = ''"
    >
        <template #prefix><sys-ui-icon name="search" size="sm" /></template>
        <template #suffix>{{ searchQuery.length }}/{{ MAX_QUERY_LENGTH }}</template>
    </sys-ui-input>
    <output>{{ locale === 'en' ? 'Last search:' : '上次搜索：' }} {{ submittedQuery || '—' }}</output>
</template>
