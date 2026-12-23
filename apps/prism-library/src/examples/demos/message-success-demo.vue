<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, message } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择保存草稿按钮和成功提示的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const version = ref(0);
/** 连续保存时用同一个消息键更新版本号，不堆叠成功提示。 */
function saveDraft() {
    version.value++;
    message.success({ content: `${label('草稿已保存', 'Draft saved')} · ${version.value}`, key: 'draft-saved' });
}
</script>

<template>
    <a-button type="primary" @click="saveDraft">{{ label('保存草稿', 'Save draft') }}</a-button>
</template>
