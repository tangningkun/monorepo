<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiButton, SysUiMessage } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = ref(true);
</script>

<template>
    <sys-ui-button @click="open = true">{{ label('模拟失败', 'Simulate failure') }}</sys-ui-button>
    <sys-ui-message v-model:open="open" tone="error" :duration="0">{{
        label('同步失败，草稿仍保存在本地。', 'Sync failed. Your local draft is safe.')
    }}</sys-ui-message>
</template>
