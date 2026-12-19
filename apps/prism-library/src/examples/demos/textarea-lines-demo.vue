<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiTextarea } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const text = ref('');
</script>

<template>
    <sys-ui-textarea
        v-model="text"
        :rows="3"
        :aria-label="label('交接清单', 'Handover list')"
        :placeholder="label('每行输入一项', 'One item per line')"
    />
    <output
        >{{ label('已填写行数', 'Non-empty lines') }} ·
        {{ text.split('\n').filter((line) => line.trim()).length }}</output
    >
</template>
