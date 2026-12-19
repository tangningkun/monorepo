<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiNumberInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const price = ref<number | null>(12.5);
const quantity = ref<number | null>(3);
const total = computed(() => {
    if (price.value === null || quantity.value === null) {
        return '—';
    }
    return new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'CNY' }).format(
        price.value * quantity.value,
    );
});
</script>

<template>
    <sys-ui-number-input
        v-model="price"
        :aria-label="locale === 'en' ? 'Unit price in yuan' : '单价（元）'"
        :min="0"
        :max="9999"
        :precision="2"
        :step="0.1"
    >
        <template #prefix>{{ locale === 'en' ? 'Price' : '单价' }} ¥</template>
    </sys-ui-number-input>
    <sys-ui-number-input
        v-model="quantity"
        :aria-label="locale === 'en' ? 'Quantity' : '数量'"
        :min="1"
        :max="99"
        :precision="0"
    >
        <template #prefix>{{ locale === 'en' ? 'Quantity' : '数量' }}</template>
    </sys-ui-number-input>
    <output>{{ locale === 'en' ? 'Total:' : '总价：' }} {{ total }}</output>
</template>
