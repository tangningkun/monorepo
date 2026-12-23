<script setup lang="ts">
import { formatCurrency } from '@prism/utils';
import { computed, ref } from 'vue';
import { InputNumber as AInputNumber } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const price = ref<number | null>(12.5);
const quantity = ref<number | null>(3);
const total = computed(() => {
    if (price.value === null || quantity.value === null) {
        return '—';
    }
    return formatCurrency(price.value * quantity.value, 'CNY', locale.value);
});
</script>

<template>
    <a-input-number
        class="w-48!"
        :value="price ?? ''"
        :aria-label="locale === 'en' ? 'Unit price in yuan' : '单价（元）'"
        :min="0"
        :max="9999"
        :precision="2"
        :step="0.1"
        @update:value="price = $event == null ? null : Number($event)"
    >
        <template #prefix>{{ locale === 'en' ? 'Price' : '单价' }} ¥</template>
    </a-input-number>
    <a-input-number
        class="w-48!"
        :value="quantity ?? ''"
        :aria-label="locale === 'en' ? 'Quantity' : '数量'"
        :min="1"
        :max="99"
        :precision="0"
        @update:value="quantity = $event == null ? null : Number($event)"
    >
        <template #prefix>{{ locale === 'en' ? 'Quantity' : '数量' }}</template>
    </a-input-number>
    <output>{{ locale === 'en' ? 'Total:' : '总价：' }} {{ total }}</output>
</template>
