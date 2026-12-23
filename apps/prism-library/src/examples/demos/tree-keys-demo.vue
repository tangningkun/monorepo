<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Tree as ATree } from 'ant-design-vue';
import { useI18n, useTreeState, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const GUIDE = { value: 'guide/v1', label: '参观指南', labelEn: 'Visitor guide' };
const { treeData } = useTreeState({
    options: [
        { value: 0, label: '东展厅', labelEn: 'East hall', children: [GUIDE] },
        { value: '0', label: '西展厅', labelEn: 'West hall', children: [GUIDE] },
    ],
});
const isReversed = ref(false);
const halls = computed(() => (isReversed.value ? [...treeData.value].reverse() : treeData.value));
const selectedKeys = ref<OptionKey[]>([]);
const expandedKeys = ref<OptionKey[]>(treeData.value.map((hall) => hall.key));
</script>

<template>
    <a-tree
        v-model:selected-keys="selectedKeys"
        v-model:expanded-keys="expandedKeys"
        class="w-full focus-within:outline-2 focus-within:outline-(--m-primary)"
        :tree-data="halls"
        :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
        :aria-label="locale === 'en' ? 'Exhibition guides' : '展厅指南'"
        :active-key="treeData[0].key"
        show-line
    />
    <a-button @click="isReversed = !isReversed">{{ locale === 'en' ? 'Reverse halls' : '调换展厅顺序' }}</a-button>
    <output>{{ locale === 'en' ? 'Path key:' : '路径键：' }} {{ selectedKeys[0] ?? '—' }}</output>
</template>
