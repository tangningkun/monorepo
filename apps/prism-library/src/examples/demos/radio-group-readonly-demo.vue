<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiRadioGroup, SysUiRadio, SysUiSwitch } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const locked = ref(true);
</script>

<template>
    <sys-ui-switch v-model="locked">{{ label('只读', 'Read only') }}</sys-ui-switch>
    <sys-ui-radio-group default-value="team" :readonly="locked" :aria-label="label('可见范围', 'Visibility')">
        <sys-ui-radio value="team">{{ label('团队', 'Team') }}</sys-ui-radio>
        <sys-ui-radio value="private">{{ label('仅自己', 'Only me') }}</sys-ui-radio>
    </sys-ui-radio-group>
</template>
