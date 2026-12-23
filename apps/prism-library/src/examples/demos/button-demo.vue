<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const itemCount = ref(0);
</script>

<template>
    <a-button type="primary" @click="itemCount++">
        <template #icon><prism-icon name="plus" size="sm" /></template>
        {{ locale === 'en' ? 'Add item' : '添加一项' }}
    </a-button>
    <a-button :disabled="itemCount === 0" @click="itemCount = 0">
        {{ locale === 'en' ? 'Reset' : '重置' }}
    </a-button>
    <output>{{ locale === 'en' ? 'Total:' : '合计：' }} {{ itemCount }}</output>
</template>
