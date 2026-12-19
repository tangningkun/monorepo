<script setup lang="ts">
import { useI18n, SysUiRadioGroup, SysUiRadio } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
</script>

<template>
    <sys-ui-radio-group default-value="day" :aria-label="label('汇总周期', 'Summary frequency')" vertical>
        <sys-ui-radio value="day">{{ label('每天', 'Daily') }}</sys-ui-radio>
        <sys-ui-radio value="week" disabled>{{ label('每周（暂停）', 'Weekly (paused)') }}</sys-ui-radio>
        <sys-ui-radio value="month">{{ label('每月', 'Monthly') }}</sys-ui-radio>
    </sys-ui-radio-group>
</template>
