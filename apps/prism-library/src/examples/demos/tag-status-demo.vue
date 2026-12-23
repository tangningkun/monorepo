<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Tag as ATag } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const steps = [
    {
        label: '草稿',
        labelEn: 'Draft',
        icon: 'message',
        color: 'default',
        action: '提交审核',
        actionEn: 'Request review',
    },
    { label: '待审核', labelEn: 'In review', icon: 'clock', color: 'warning', action: '通过审核', actionEn: 'Approve' },
    {
        label: '已通过',
        labelEn: 'Approved',
        icon: 'check',
        color: 'success',
        action: '新建草稿',
        actionEn: 'New draft',
    },
] as const;
const step = ref(0);
</script>

<template>
    <a-tag :color="steps[step].color" role="status">
        <template #icon><prism-icon :name="steps[step].icon" size="sm" /></template>
        {{ locale === 'en' ? steps[step].labelEn : steps[step].label }}
    </a-tag>
    <a-button size="small" @click="step = (step + 1) % steps.length">
        {{ locale === 'en' ? steps[step].actionEn : steps[step].action }}
    </a-button>
</template>
