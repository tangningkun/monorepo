<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import {
    applyGridFilters,
    createQuery,
    PrismDataGrid,
    PrismDataGridColumn,
    useI18n,
    type GridLoad,
    type RowKey,
} from '@prism/ui';

const { locale } = useI18n();
const selected = ref<RowKey[]>([]);
const archive = ref(false);
const query = ref(createQuery({ pageSize: 3 }));

/** 两个数据源的行键各自有效，故意复用编号以验证切换时不会串选。 */
function loadSource(prefix: string): GridLoad<{ id: number; code: string }> {
    const records = Array.from({ length: 7 }, (_, id) => ({ id, code: `${prefix}-${id}` }));
    return async ({ query: { page, pageSize } }, signal) => {
        await mockDelay(160, signal);
        return { rows: records.slice((page - 1) * pageSize, page * pageSize), total: records.length };
    };
}
const loadCurrent = loadSource('CUR');
const loadArchive = loadSource('ARC');

/** 在同一次更新中替换加载器、回首页并清除旧键。 */
function switchSource() {
    archive.value = !archive.value;
    query.value = applyGridFilters(query.value);
    selected.value = [];
}
</script>

<template>
    <prism-data-grid
        v-model:query="query"
        v-model:selected-keys="selected"
        :load="archive ? loadArchive : loadCurrent"
        row-key="id"
        selection="multiple"
        :page-sizes="[]"
        :column-chooser="false"
    >
        <prism-data-grid-column id="id" field="id" title="ID" />
        <prism-data-grid-column id="code" field="code" :title="locale === 'en' ? 'Record' : '记录'" />
        <template #toolbar>
            <a-button @click="switchSource">{{
                archive
                    ? locale === 'en'
                        ? 'Switch to current'
                        : '切换到当前'
                    : locale === 'en'
                      ? 'Switch to archive'
                      : '切换到归档'
            }}</a-button>
            <a-button :disabled="!selected.length" @click="selected = []">{{
                locale === 'en' ? 'Clear all pages' : '清空跨页选择'
            }}</a-button>
            <output>{{ locale === 'en' ? 'Selected IDs' : '已选编号' }} · {{ selected.join(', ') || '—' }}</output>
        </template>
    </prism-data-grid>
</template>
