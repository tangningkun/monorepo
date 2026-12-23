<script setup lang="ts">
import { ref } from 'vue';
import { Empty as AEmpty, Input as AInput, Tree as ATree } from 'ant-design-vue';
import { useI18n, useTreeSearch, useTreeState, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const { treeData } = useTreeState({
    options: [
        {
            value: 'east',
            label: '东区仓',
            labelEn: 'East depot',
            children: [
                { value: 'packing', label: '包装区', labelEn: 'Packing' },
                { value: 'cold', label: '冷藏区', labelEn: 'Cold storage' },
            ],
        },
        {
            value: 'south',
            label: '南区仓',
            labelEn: 'South depot',
            children: [
                { value: 'packing', label: '包装区', labelEn: 'Packing' },
                { value: 'returns', label: '退货区', labelEn: 'Returns' },
            ],
        },
    ],
});
const selectedKeys = ref<OptionKey[]>([]);
const { query, results, expandedKeys } = useTreeSearch(() => treeData.value);
</script>

<template>
    <a-input
        v-model:value="query"
        type="search"
        allow-clear
        :placeholder="locale === 'en' ? 'Try Packing' : '试试输入 Packing'"
        :aria-label="locale === 'en' ? 'Find a depot or zone' : '查找仓库或分区'"
    />
    <a-tree
        v-if="results.length"
        v-model:selected-keys="selectedKeys"
        v-model:expanded-keys="expandedKeys"
        class="w-full focus-within:outline-2 focus-within:outline-(--m-primary)"
        :tree-data="results"
        :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
        :aria-label="locale === 'en' ? 'Storage zones' : '仓库分区'"
        :active-key="results[0].key"
        :motion="null"
    />
    <a-empty
        v-else
        :description="
            locale === 'en' ? 'No match. Clear the search to see all zones.' : '没有匹配项，清空搜索可恢复全部分区。'
        "
    />
    <output>{{ locale === 'en' ? 'Selected path:' : '已选路径：' }} {{ selectedKeys[0] ?? '—' }}</output>
</template>
