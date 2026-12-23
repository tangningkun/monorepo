<script setup lang="ts">
import { ref, computed } from 'vue';
import { Select as ASelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const methods = [
    { value: 0, label: '门店自提', labelEn: 'Store pickup' },
    { value: 8, label: '普通快递', labelEn: 'Standard delivery' },
    { value: 20, label: '当日送达', labelEn: 'Same-day delivery' },
];
const fee = ref<number | undefined>(0);
const options = computed(() =>
    methods.map((option) => ({
        ...option,
        label: locale.value === 'en' ? option.labelEn : option.label,
        keywords: [option.label, option.labelEn, option.value].join(' '),
    })),
);
</script>

<template>
    <a-select
        v-model:value="fee"
        class="w-full"
        :options="options"
        option-filter-prop="keywords"
        show-search
        :aria-label="locale === 'en' ? 'Delivery method' : '配送方式'"
        :placeholder="locale === 'en' ? 'Choose delivery' : '选择配送方式'"
        allow-clear
        @input-key-down="($event.isComposing || $event.keyCode === 229) && $event.stopPropagation()"
    />
    <output>
        <template v-if="fee === undefined">{{ locale === 'en' ? 'Delivery not set' : '未选择配送方式' }}</template>
        <template v-else>{{ locale === 'en' ? 'Delivery fee:' : '运费：' }} ¥{{ fee }}</template>
    </output>
</template>
