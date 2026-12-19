<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiButton, SysUiMessage } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const version = ref(0);
</script>

<template>
    <sys-ui-button variant="primary" @click="version++">{{ label('保存草稿', 'Save draft') }}</sys-ui-button>
    <sys-ui-message v-if="version" :key="version" tone="success"
        >{{ label('草稿已保存', 'Draft saved') }} · {{ version }}</sys-ui-message
    >
</template>
