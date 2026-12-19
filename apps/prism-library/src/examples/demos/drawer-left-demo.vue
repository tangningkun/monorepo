<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiDrawer, SysUiButton, SysUiCheckbox } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = ref(false);
const mine = ref(true);
</script>

<template>
    <sys-ui-button @click="open = true">{{ label('打开筛选', 'Show filters') }}</sys-ui-button>
    <output>{{ mine ? label('仅我的任务', 'My tasks') : label('全部任务', 'All tasks') }}</output>
    <sys-ui-drawer v-model:open="open" placement="left" :width="320" :title="label('筛选任务', 'Filter tasks')">
        <sys-ui-checkbox v-model="mine">{{ label('只看我的任务', 'Only my tasks') }}</sys-ui-checkbox>
    </sys-ui-drawer>
</template>
