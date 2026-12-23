<script setup lang="ts">
import { ref, computed, h } from 'vue';
import { Cascader as ACascader, Tag as ATag } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const item = ref<string[]>([]);
const options = computed(() => {
    const english = locale.value === 'en';
    /** 每个可选规格使用独立的标签节点，避免多处复用同一个 VNode。 */
    const inStock = () => h(ATag, { color: 'success' }, () => (english ? 'In stock' : '有货'));
    const soldOut = h(ATag, { color: 'warning' }, () => (english ? 'Sold out' : '售罄'));
    return [
        {
            value: 'notebook',
            label: english ? 'Notebook' : '笔记本',
            children: [
                { value: 'a4', disabled: true, label: h('span', ['A4 ', soldOut]) },
                { value: 'a5', label: h('span', ['A5 ', inStock()]) },
            ],
        },
        {
            value: 'pen',
            label: english ? 'Pen' : '钢笔',
            children: [
                { value: 'fine', label: h('span', [english ? 'Fine ' : '细尖 ', inStock()]) },
                { value: 'medium', label: h('span', [english ? 'Medium ' : '中尖 ', inStock()]) },
            ],
        },
    ];
});
</script>

<template>
    <a-cascader
        v-model:value="item"
        class="w-full"
        :options="options"
        :aria-label="locale === 'en' ? 'Stationery' : '文具规格'"
        :placeholder="locale === 'en' ? 'Choose stationery' : '选择文具'"
        allow-clear
    />
    <output v-if="item?.length"
        >{{ locale === 'en' ? 'Item code:' : '商品编号：' }} {{ item.join('-').toUpperCase() }}</output
    >
</template>
