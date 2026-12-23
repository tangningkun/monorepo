<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { PrismDataGrid, PrismDataGridColumn, useI18n, usePagedQuery } from '@prism/ui';

const { locale } = useI18n();
const records = [{ id: 1 }, { id: 2 }, { id: 3 }];
const removed = ref(false);
const { items, page, loading, loadPage } = usePagedQuery<{ id: number }>(
    async ({ skip, pageSize }, signal) => {
        await mockDelay(150, signal);
        const current = removed.value ? records.slice(0, 2) : records;
        return { items: current.slice(skip, skip + pageSize), hasMore: skip + pageSize < current.length };
    },
    { pageSize: 2 },
);
void loadPage(2);
/** 在样本中移除或恢复唯一的末页记录，刷新原页以验证一次性回退。 */
function toggleLast() {
    removed.value = !removed.value;
    void loadPage(2);
}
</script>

<template>
    <a-button :disabled="loading" @click="toggleLast">{{
        removed ? (locale === 'en' ? 'Restore last row' : '恢复末行') : locale === 'en' ? 'Remove last row' : '删除末行'
    }}</a-button>
    <output>{{ locale === 'en' ? `Page ${page}` : `第 ${page} 页` }}</output>
    <prism-data-grid
        v-if="items.length"
        :rows="items"
        :paging="false"
        :column-chooser="false"
        row-key="id"
        :aria-busy="loading"
    >
        <prism-data-grid-column id="id" field="id" title="ID" />
    </prism-data-grid>
</template>
