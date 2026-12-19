<script setup lang="ts">
import PageShell from '@prism/micro/page-shell';
import { provideTaskSession } from '@prism/mock/task-session';
import { useI18n } from '@prism/ui';
import { tasks } from './catalog';

const { t } = useI18n();
provideTaskSession();
</script>

<template>
    <page-shell :catalog="tasks" :title="t('tasks.title')" />
</template>
