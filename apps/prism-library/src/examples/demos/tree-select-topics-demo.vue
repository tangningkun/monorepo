<script setup lang="ts">
import { ref, computed } from 'vue';
import { TreeSelect as ATreeSelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const topics = computed(() => [
    {
        value: 'news',
        title: locale.value === 'en' ? 'News digest' : '新闻摘要',
        children: [
            { value: 'culture', title: locale.value === 'en' ? 'Culture updates' : '文化快讯' },
            { value: 'tech', title: locale.value === 'en' ? 'Tech updates' : '科技快讯' },
        ],
    },
    { value: 'events', title: locale.value === 'en' ? 'Event alerts' : '活动提醒' },
]);
const subscriptions = ref([{ value: 'tech' }]);
</script>

<template>
    <a-tree-select
        v-model:value="subscriptions"
        class="w-full"
        :tree-data="topics"
        :aria-label="locale === 'en' ? 'Subscriptions' : '订阅栏目'"
        multiple
        tree-checkable
        tree-check-strictly
        allow-clear
    >
        <template #title="{ title, value }">
            {{ title }}
            <small>{{
                topics.some((topic) => topic.value === value)
                    ? locale === 'en'
                        ? 'Weekly'
                        : '每周'
                    : locale === 'en'
                      ? 'Daily'
                      : '每日'
            }}</small>
        </template>
    </a-tree-select>
    <output>{{ locale === 'en' ? 'Subscriptions:' : '已订阅：' }} {{ subscriptions.length }}</output>
</template>
