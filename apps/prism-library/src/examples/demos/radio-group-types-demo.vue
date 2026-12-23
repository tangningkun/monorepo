<script setup lang="ts">
import { ref } from 'vue';
import { Radio as ARadio, RadioGroup as ARadioGroup } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择选项文案，不改变选项值的类型。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const selected = ref<string | number>(0);
</script>

<template>
    <a-radio-group v-model:value="selected" :aria-label="label('键值类型', 'Key type')">
        <a-radio :value="0">{{ label('数字 0', 'Number 0') }}</a-radio>
        <a-radio value="0">{{ label('字符串 0', 'String 0') }}</a-radio>
    </a-radio-group>
    <output>{{ JSON.stringify(selected) }} · {{ typeof selected }}</output>
</template>
