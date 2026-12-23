<script setup lang="ts">
import { ref } from 'vue';
import { Pagination as APagination } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const TOTAL_ITEMS = 86;
const { locale } = useI18n();
const currentPage = ref(2);
const pageSize = ref(10);
</script>

<template>
    <a-pagination
        v-model:current="currentPage"
        v-model:page-size="pageSize"
        :total="TOTAL_ITEMS"
        responsive
        show-less-items
        show-size-changer
        :page-size-options="['10', '20', '50']"
    />
    <output>
        {{ locale === 'en' ? 'Showing' : '当前显示' }}
        {{ (currentPage - 1) * pageSize + 1 }}–{{ Math.min(currentPage * pageSize, TOTAL_ITEMS) }}
    </output>
</template>
