<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiTextarea, SysUiSwitch } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const locked = ref(true);
</script>

<template>
    <sys-ui-switch v-model="locked">{{ label('只读', 'Read only') }}</sys-ui-switch>
    <sys-ui-textarea
        default-value="Release 1.0"
        :readonly="locked"
        :rows="2"
        :aria-label="label('版本说明', 'Release notes')"
    />
</template>
