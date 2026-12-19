<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiIcon, SysUiTag, useI18n } from '@prism/ui';

const { locale } = useI18n();
const steps = [
    {
        label: '草稿',
        labelEn: 'Draft',
        icon: 'message',
        tone: 'neutral',
        action: '提交审核',
        actionEn: 'Request review',
    },
    { label: '待审核', labelEn: 'In review', icon: 'clock', tone: 'warning', action: '通过审核', actionEn: 'Approve' },
    { label: '已通过', labelEn: 'Approved', icon: 'check', tone: 'success', action: '新建草稿', actionEn: 'New draft' },
] as const;
const step = ref(0);
</script>

<template>
    <sys-ui-tag :tone="steps[step].tone" role="status">
        <template #icon><sys-ui-icon :name="steps[step].icon" size="sm" /></template>
        {{ locale === 'en' ? steps[step].labelEn : steps[step].label }}
    </sys-ui-tag>
    <sys-ui-button size="sm" @click="step = (step + 1) % steps.length">
        {{ locale === 'en' ? steps[step].actionEn : steps[step].action }}
    </sys-ui-button>
</template>
