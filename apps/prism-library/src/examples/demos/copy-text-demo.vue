<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue';
import { PrismIcon, useI18n, useTextCopy } from '@prism/ui';

const { locale } = useI18n();
const { copy, status } = useTextCopy();
const TICKET_ID = 'PRISM-2048';
</script>

<template>
    <code class="select-all">{{ TICKET_ID }}</code>
    <a-button type="primary" :loading="status === 'pending'" @click="copy(TICKET_ID)">
        <template #icon><prism-icon :name="status === 'copied' ? 'check' : 'copy'" size="sm" /></template>
        {{ locale === 'en' ? 'Copy ID' : '复制编号' }}
    </a-button>
    <output>
        <template v-if="status === 'copied'">{{ locale === 'en' ? 'ID copied' : '编号已复制' }}</template>
        <template v-else-if="status === 'manual'">{{
            locale === 'en' ? 'Select the ID and copy it manually.' : '请选中编号手动复制。'
        }}</template>
    </output>
</template>
