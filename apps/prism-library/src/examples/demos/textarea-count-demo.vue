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
        :max-length="80"
        show-count
        clearable
        :aria-label="label('摘要', 'Summary')"
        :placeholder="label('记录本次更新…', 'Describe this update…')"
    />
</template>
