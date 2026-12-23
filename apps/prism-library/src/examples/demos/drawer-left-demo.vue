<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Checkbox as ACheckbox, Drawer as ADrawer } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择任务筛选界面的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = useOverlayOpen();
const mine = ref(true);
</script>

<template>
    <a-button @click="open = true">{{ label('打开筛选', 'Show filters') }}</a-button>
    <output>{{ mine ? label('仅我的任务', 'My tasks') : label('全部任务', 'All tasks') }}</output>
    <a-drawer v-model:open="open" placement="left" width="min(320px, 100vw)" :title="label('筛选任务', 'Filter tasks')">
        <a-checkbox v-model:checked="mine">{{ label('只看我的任务', 'Only my tasks') }}</a-checkbox>
    </a-drawer>
</template>
