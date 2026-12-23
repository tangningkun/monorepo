<script setup lang="ts">
import { ref } from 'vue';
import { Alert as AAlert, Button as AButton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择同步失败提示和按钮的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = ref(true);
</script>

<template>
    <a-button @click="open = true">{{ label('模拟失败', 'Simulate failure') }}</a-button>
    <a-alert
        v-if="open"
        type="error"
        show-icon
        closable
        :after-close="() => (open = false)"
        :message="label('同步失败，草稿仍保存在本地。', 'Sync failed. Your local draft is safe.')"
    />
</template>
