<script setup lang="ts">
import { ref } from 'vue';
import { SysUiNumberInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const discount = ref<number | null>(15);
const rejected = ref('');
</script>

<template>
    <sys-ui-number-input
        v-model="discount"
        :min="0"
        :max="100"
        :aria-label="locale === 'en' ? 'Discount percentage' : '优惠百分比'"
        placeholder="0–100"
        clearable
        @invalid="rejected = $event"
        @clear="rejected = ''"
    >
        <template #suffix>%</template>
    </sys-ui-number-input>
    <output>{{ locale === 'en' ? 'Applied discount:' : '生效优惠：' }} {{ discount ?? 0 }}%</output>
    <output v-if="rejected"
        >{{ locale === 'en' ? 'Last rejected entry:' : '上次被拒绝的输入：' }} {{ rejected }}</output
    >
</template>
