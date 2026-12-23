<script setup lang="ts">
import { ref } from 'vue';
import { Cascader as ACascader, type CascaderProps } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const catalog = [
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
const category = ref<(string | number)[]>([]);
const lastPath = ref<(string | number)[]>([]);
/** 显示当前浏览路径，只在到达叶子或清空时更新已选分类。 */
const browse: CascaderProps['onChange'] = (path, selected) => {
    lastPath.value = path?.flat() ?? [];
    if (!selected?.flat().at(-1)?.children?.length) {
        category.value = lastPath.value;
    }
};
</script>

<template>
    <a-cascader
        class="w-full"
        :value="category"
        change-on-select
        :field-names="{ label: locale === 'en' ? 'labelEn' : 'label' }"
        :options="catalog"
        :aria-label="locale === 'en' ? 'Book category' : '图书分类'"
        allow-clear
        @change="browse"
    />
    <output>{{ locale === 'en' ? 'Last browsed:' : '上次浏览：' }} {{ lastPath.join(' / ') || '—' }}</output>
    <output>{{ locale === 'en' ? 'Applied:' : '已应用：' }} {{ category.join(' / ') || '—' }}</output>
</template>
