<script setup lang="ts">
import { ref } from 'vue';
import { Textarea as ATextarea } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择交接清单和行数提示的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const text = ref('');
</script>

<template>
    <a-textarea
        v-model:value="text"
        :rows="3"
        :aria-label="label('交接清单', 'Handover list')"
        :placeholder="label('每行输入一项', 'One item per line')"
    />
    <output
        >{{ label('已填写行数', 'Non-empty lines') }} ·
        {{ text.split('\n').filter((line) => line.trim()).length }}</output
    >
</template>
