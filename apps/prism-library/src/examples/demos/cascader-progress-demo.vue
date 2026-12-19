<script setup lang="ts">
import { ref } from 'vue';
import { SysUiCascader, useI18n, type Option, type OptionKey } from '@prism/ui';

const catalog: Option[] = [
    {
        value: 'books',
        label: '图书',
        labelEn: 'Books',
        children: [
            {
                value: 'art',
                label: '艺术',
                labelEn: 'Art',
                children: [
                    { value: 'drawing', label: '素描', labelEn: 'Drawing' },
                    { value: 'painting', label: '油画', labelEn: 'Painting' },
                ],
            },
            {
                value: 'music',
                label: '音乐',
                labelEn: 'Music',
                children: [{ value: 'piano', label: '钢琴', labelEn: 'Piano' }],
            },
        ],
    },
];
const { locale } = useI18n();
const category = ref<OptionKey[]>([]);
const lastPath = ref<OptionKey[]>([]);
</script>

<template>
    <sys-ui-cascader
        v-model="category"
        :options="catalog"
        :aria-label="locale === 'en' ? 'Book category' : '图书分类'"
        clearable
        @path-change="lastPath = $event"
        @clear="lastPath = []"
    />
    <output>{{ locale === 'en' ? 'Last browsed:' : '上次浏览：' }} {{ lastPath.join(' / ') || '—' }}</output>
    <output>{{ locale === 'en' ? 'Applied:' : '已应用：' }} {{ category.join(' / ') || '—' }}</output>
</template>
