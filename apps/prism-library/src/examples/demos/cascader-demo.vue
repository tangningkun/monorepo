<script setup lang="ts">
import { ref } from 'vue';
import { SysUiCascader, useI18n, type Option, type OptionKey } from '@prism/ui';

const REGIONS: Option[] = [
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
const { locale } = useI18n();
const cityPath = ref<OptionKey[]>([]);
</script>

<template>
    <sys-ui-cascader v-model="cityPath" :options="REGIONS" :aria-label="locale === 'en' ? 'City' : '城市'" clearable />
    <output>{{ locale === 'en' ? 'Path:' : '完整路径：' }} {{ JSON.stringify(cityPath) }}</output>
</template>
