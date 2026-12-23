<script setup lang="ts">
import { ref } from 'vue';
import { Checkbox as ACheckbox, Spin as ASpin, Switch as ASwitch } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const INDICATOR_DELAY_MS = 200;
const { locale } = useI18n();
const isLoading = ref(true);
const isBlocking = ref(true);
const isReviewed = ref(false);
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="isLoading" />{{ locale === 'en' ? 'Loading' : '加载中' }}</label
    >
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="isBlocking" />{{ locale === 'en' ? 'Block interaction' : '阻止交互' }}</label
    >
    <div class="flex items-center gap-3 rounded-lg border border-(--m-line) p-4">
        <a-spin :spinning="isLoading" :delay="INDICATOR_DELAY_MS" />
        <a-checkbox v-model:checked="isReviewed" :disabled="isLoading && isBlocking">{{
            locale === 'en' ? 'Reviewed' : '已审核'
        }}</a-checkbox>
    </div>
</template>
