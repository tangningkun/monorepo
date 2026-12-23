<script setup lang="ts">
import { ref } from 'vue';
import { Switch as ASwitch, Textarea as ATextarea } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择只读开关和版本说明输入框的中英文标签。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const locked = ref(true);
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="locked" />{{ label('只读', 'Read only') }}</label
    >
    <a-textarea
        default-value="Release 1.0"
        :readonly="locked"
        :rows="2"
        :aria-label="label('版本说明', 'Release notes')"
    />
</template>
