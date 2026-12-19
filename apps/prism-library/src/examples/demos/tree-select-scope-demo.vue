<script setup lang="ts">
import { ref } from 'vue';
import { SysUiSwitch, SysUiTreeSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const channels: Option[] = [
    {
        value: 'studio',
        label: '工作室',
        labelEn: 'Studio',
        children: [
            { value: 'design', label: '设计讨论', labelEn: 'Design chat' },
            { value: 'notes', label: '每周记录', labelEn: 'Weekly notes' },
        ],
    },
];
const { locale } = useI18n();
const favoritesOnly = ref(true);
const channel = ref<OptionKey | null>(null);
</script>

<template>
    <sys-ui-switch v-model="favoritesOnly" @change="channel = null">{{
        locale === 'en' ? 'Favorites only' : '仅收藏'
    }}</sys-ui-switch>
    <sys-ui-tree-select
        v-model="channel"
        :options="favoritesOnly ? [] : channels"
        :aria-label="locale === 'en' ? 'Channel' : '频道'"
        :placeholder="locale === 'en' ? 'Choose a channel' : '选择频道'"
        clearable
    >
        <template #empty>{{
            locale === 'en'
                ? 'No favorites yet. Turn off the filter to see all channels.'
                : '暂无收藏，请关闭筛选查看全部频道。'
        }}</template>
    </sys-ui-tree-select>
</template>
