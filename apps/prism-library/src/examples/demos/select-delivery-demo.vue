<script setup lang="ts">
import { ref } from 'vue';
import { SysUiSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const methods: Option[] = [
    { value: 0, label: '门店自提', labelEn: 'Store pickup' },
    { value: 8, label: '普通快递', labelEn: 'Standard delivery' },
    { value: 20, label: '当日送达', labelEn: 'Same-day delivery' },
];
const { locale } = useI18n();
const fee = ref<OptionKey | null>(0);
</script>

<template>
    <sys-ui-select
        v-model="fee"
        :options="methods"
        :aria-label="locale === 'en' ? 'Delivery method' : '配送方式'"
        :placeholder="locale === 'en' ? 'Choose delivery' : '选择配送方式'"
        clearable
    />
    <output>
        <template v-if="fee === null">{{ locale === 'en' ? 'Delivery not set' : '未选择配送方式' }}</template>
        <template v-else>{{ locale === 'en' ? 'Delivery fee:' : '运费：' }} ¥{{ fee }}</template>
    </output>
</template>
