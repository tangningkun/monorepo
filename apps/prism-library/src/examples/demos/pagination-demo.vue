<script setup lang="ts">
import { ref } from 'vue';
import { SysUiPagination, useI18n } from '@prism/ui';

const TOTAL_ITEMS = 86;
const { locale } = useI18n();
const currentPage = ref(2);
const pageSize = ref(10);
</script>

<template>
    <sys-ui-pagination
        v-model:page="currentPage"
        v-model:page-size="pageSize"
        :total="TOTAL_ITEMS"
        :page-sizes="[10, 20, 50]"
    />
    <output>
        {{ locale === 'en' ? 'Showing' : '当前显示' }}
        {{ (currentPage - 1) * pageSize + 1 }}–{{ Math.min(currentPage * pageSize, TOTAL_ITEMS) }}
    </output>
</template>
