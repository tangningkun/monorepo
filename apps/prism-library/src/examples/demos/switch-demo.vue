<script setup lang="ts">
import { ref } from 'vue';
import { SysUiIcon, SysUiSwitch, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isPreviewVisible = ref(true);
</script>

<template>
    <sys-ui-switch v-model="isPreviewVisible">
        <template #checked><sys-ui-icon name="eye" size="xxs" /></template>
        <template #unchecked><sys-ui-icon name="hidden" size="xxs" /></template>
        {{ locale === 'en' ? 'Show preview' : '显示预览' }}
    </sys-ui-switch>
    <output>{{ isPreviewVisible ? 'Prism Web' : '•••••' }}</output>
</template>
