<script setup lang="ts">
import { ref } from 'vue';
import { Radio as ARadio, RadioGroup as ARadioGroup, Switch as ASwitch } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择只读开关和可见范围选项的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const locked = ref(true);
const visibility = ref('team');
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="locked" />{{ label('只读', 'Read only') }}</label
    >
    <a-radio-group v-model:value="visibility" :disabled="locked" :aria-label="label('可见范围', 'Visibility')">
        <a-radio value="team">{{ label('团队', 'Team') }}</a-radio>
        <a-radio value="private">{{ label('仅自己', 'Only me') }}</a-radio>
    </a-radio-group>
</template>
