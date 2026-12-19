<script setup lang="ts">
import PageShell from '@prism/micro/page-shell';
import { provideTaskSession } from '@prism/mock/task-session';
import { useI18n } from '@prism/ui';
import { workbench } from './catalog';

const { t } = useI18n();
provideTaskSession();
</script>

<template>
    <div class="workbench">
        <page-shell :catalog="workbench" :title="t('home.navigation')" />
    </div>
</template>
