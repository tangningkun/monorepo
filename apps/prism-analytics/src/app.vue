<script setup lang="ts">
import PageShell from '@prism/micro/page-shell';
import { useLocalizedTitle } from '@prism/ui';
import { analytics } from './catalog';

const label = useLocalizedTitle();
</script>

<template>
    <page-shell :catalog="analytics" :title="label({ title: '数据看板', titleEn: 'Analytics' })" />
</template>
