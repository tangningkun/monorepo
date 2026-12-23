<script setup lang="ts">
import { ref } from 'vue';
import { Alert as AAlert, Button as AButton, Switch as ASwitch } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { PrismDataGrid, PrismDataGridColumn, useI18n, usePagedQuery } from '@prism/ui';

const { locale } = useI18n();
const tickets = Array.from({ length: 8 }, (_, index) => ({ id: `TK-${100 + index}` }));
const fail = ref(false);
const { items, page, loading, hasMore, failure, loadPage, nextPage, retry } = usePagedQuery<(typeof tickets)[number]>(
    async ({ skip, pageSize }, signal) => {
        await mockDelay(350, signal);
        if (fail.value) {
            fail.value = false;
            throw new Error('offline');
        }
        return { items: tickets.slice(skip, skip + pageSize), hasMore: skip + pageSize < tickets.length };
    },
    { pageSize: 3 },
);
void loadPage();
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="fail" :disabled="loading" />{{
            locale === 'en' ? 'Fail next read' : '下次读取失败'
        }}</label
    >
    <a-alert
        v-if="failure"
        type="error"
        :message="locale === 'en' ? `Page ${failure.page} failed` : `第 ${failure.page} 页加载失败`"
    >
        <template #action
            ><a-button size="small" @click="retry()">{{ locale === 'en' ? 'Retry' : '重试' }}</a-button></template
        >
    </a-alert>
    <span v-if="loading" role="status">{{ locale === 'en' ? 'Loading…' : '正在读取…' }}</span>
    <prism-data-grid v-if="items.length" :rows="items" :paging="false" :column-chooser="false" row-key="id">
        <prism-data-grid-column id="id" field="id" :title="locale === 'en' ? 'Ticket' : '工单编号'" />
    </prism-data-grid>
    <a-button :disabled="loading || page === 1" @click="loadPage(page - 1)">{{
        locale === 'en' ? 'Previous' : '上一页'
    }}</a-button>
    <output>{{ locale === 'en' ? `Page ${page}` : `第 ${page} 页` }}</output>
    <a-button :disabled="loading || !hasMore" @click="nextPage()">{{ locale === 'en' ? 'Next' : '下一页' }}</a-button>
</template>
