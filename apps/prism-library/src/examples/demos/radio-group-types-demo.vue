<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiRadioGroup, SysUiRadio, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const selected = ref<OptionKey>(0);
</script>

<template>
    <sys-ui-radio-group v-model="selected" :aria-label="label('键值类型', 'Key type')">
        <sys-ui-radio :value="0">{{ label('数字 0', 'Number 0') }}</sys-ui-radio>
        <sys-ui-radio value="0">{{ label('字符串 0', 'String 0') }}</sys-ui-radio>
    </sys-ui-radio-group>
    <output>{{ JSON.stringify(selected) }} · {{ typeof selected }}</output>
</template>
