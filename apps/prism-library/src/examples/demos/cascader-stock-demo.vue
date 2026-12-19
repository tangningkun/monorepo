<script setup lang="ts">
import { ref } from 'vue';
import { SysUiCascader, SysUiTag, useI18n, type Option, type OptionKey } from '@prism/ui';

const products: Option[] = [
    {
        value: 'notebook',
        label: '笔记本',
        labelEn: 'Notebook',
        children: [
            { value: 'a4', label: 'A4', disabled: true },
            { value: 'a5', label: 'A5' },
        ],
    },
    {
        value: 'pen',
        label: '钢笔',
        labelEn: 'Pen',
        children: [
            { value: 'fine', label: '细尖', labelEn: 'Fine' },
            { value: 'medium', label: '中尖', labelEn: 'Medium' },
        ],
    },
];
const { locale } = useI18n();
const item = ref<OptionKey[]>([]);
</script>

<template>
    <sys-ui-cascader
        v-model="item"
        :options="products"
        :aria-label="locale === 'en' ? 'Stationery' : '文具规格'"
        :placeholder="locale === 'en' ? 'Choose stationery' : '选择文具'"
        clearable
    >
        <template #option="{ option, label, path }">
            {{ label }}
            <sys-ui-tag v-if="option.disabled" tone="warning" size="sm">{{
                locale === 'en' ? 'Sold out' : '售罄'
            }}</sys-ui-tag>
            <sys-ui-tag v-else-if="path.length === 2" tone="success" size="sm">{{
                locale === 'en' ? 'In stock' : '有货'
            }}</sys-ui-tag>
        </template>
    </sys-ui-cascader>
    <output v-if="item.length"
        >{{ locale === 'en' ? 'Item code:' : '商品编号：' }} {{ item.join('-').toUpperCase() }}</output
    >
</template>
