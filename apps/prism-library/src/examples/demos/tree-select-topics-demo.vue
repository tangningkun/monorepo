<script setup lang="ts">
import { ref } from 'vue';
import { SysUiTreeSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const topics: Option[] = [
    {
        value: 'news',
        label: '新闻摘要',
        labelEn: 'News digest',
        children: [
            { value: 'culture', label: '文化快讯', labelEn: 'Culture updates' },
            { value: 'tech', label: '科技快讯', labelEn: 'Tech updates' },
        ],
    },
    { value: 'events', label: '活动提醒', labelEn: 'Event alerts' },
];
const { locale } = useI18n();
const subscriptions = ref<OptionKey[]>(['tech']);
</script>

<template>
    <sys-ui-tree-select
        v-model="subscriptions"
        :options="topics"
        :aria-label="locale === 'en' ? 'Subscriptions' : '订阅栏目'"
        multiple
        check-strictly
        clearable
    >
        <template #node="{ label, path }">
            {{ label }}
            <small>{{
                path.length === 1 ? (locale === 'en' ? 'Weekly' : '每周') : locale === 'en' ? 'Daily' : '每日'
            }}</small>
        </template>
    </sys-ui-tree-select>
    <output>{{ locale === 'en' ? 'Subscriptions:' : '已订阅：' }} {{ subscriptions.length }}</output>
</template>
