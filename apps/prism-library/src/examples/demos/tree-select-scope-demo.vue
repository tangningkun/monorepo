<script setup lang="ts">
import { ref, computed } from 'vue';
import { TreeSelect as ATreeSelect, Switch as ASwitch } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const channels = computed(() => [
    {
        value: 'studio',
        title: locale.value === 'en' ? 'Studio' : '工作室',
        children: [
            { value: 'design', title: locale.value === 'en' ? 'Design chat' : '设计讨论' },
            { value: 'notes', title: locale.value === 'en' ? 'Weekly notes' : '每周记录' },
        ],
    },
]);
const favoritesOnly = ref(true);
const channel = ref<string>();
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="favoritesOnly" @change="channel = undefined" />{{
            locale === 'en' ? 'Favorites only' : '仅收藏'
        }}</label
    >
    <a-tree-select
        v-model:value="channel"
        class="w-full"
        :tree-data="favoritesOnly ? [] : channels"
        :aria-label="locale === 'en' ? 'Channel' : '频道'"
        :placeholder="locale === 'en' ? 'Choose a channel' : '选择频道'"
        allow-clear
    >
        <template #notFoundContent>{{
            locale === 'en'
                ? 'No favorites yet. Turn off the filter to see all channels.'
                : '暂无收藏，请关闭筛选查看全部频道。'
        }}</template>
    </a-tree-select>
</template>
