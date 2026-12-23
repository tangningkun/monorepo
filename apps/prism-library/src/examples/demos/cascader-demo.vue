<script setup lang="ts">
import { ref } from 'vue';
import { Cascader as ACascader } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const REGIONS = [
    {
        value: 'east',
        label: '华东',
        labelEn: 'East China',
        children: [
            { value: 'sh', label: '上海', labelEn: 'Shanghai' },
            { value: 'hz', label: '杭州', labelEn: 'Hangzhou' },
        ],
    },
    {
        value: 'south',
        label: '华南',
        labelEn: 'South China',
        children: [
            { value: 'gz', label: '广州', labelEn: 'Guangzhou' },
            { value: 'sz', label: '深圳', labelEn: 'Shenzhen' },
        ],
    },
];
const cityPath = ref<string[]>([]);
</script>

<template>
    <a-cascader
        v-model:value="cityPath"
        class="w-full"
        :field-names="{ label: locale === 'en' ? 'labelEn' : 'label' }"
        :options="REGIONS"
        :aria-label="locale === 'en' ? 'City' : '城市'"
        allow-clear
    />
    <output>{{ locale === 'en' ? 'Path:' : '完整路径：' }} {{ JSON.stringify(cityPath ?? []) }}</output>
</template>
