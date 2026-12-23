<script setup lang="ts">
import { ref } from 'vue';
import { Textarea as ATextarea } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择摘要输入框的中文或英文标签和占位提示。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const text = ref('');
</script>

<template>
    <a-textarea
        v-model:value="text"
        :maxlength="80"
        show-count
        allow-clear
        :aria-label="label('摘要', 'Summary')"
        :placeholder="label('记录本次更新…', 'Describe this update…')"
    />
</template>
