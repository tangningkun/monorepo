<script setup lang="ts">
import { ref } from 'vue';
import { SysUiIcon, SysUiSelect, SysUiTag, useI18n, type Option, type OptionKey } from '@prism/ui';

const members: Option[] = [
    { value: 'lin', label: '林溪', labelEn: 'Lin' },
    { value: 'chen', label: '陈雨', labelEn: 'Chen' },
    { value: 'zhou', label: '周宁', labelEn: 'Zhou', disabled: true },
];
const { locale } = useI18n();
const reviewer = ref<OptionKey>('lin');
</script>

<template>
    <sys-ui-select v-model="reviewer" :options="members" :aria-label="locale === 'en' ? 'Reviewer' : '审核人'">
        <template #option="{ option, label, selected }">
            <sys-ui-icon name="user" size="sm" />
            <span>{{ label }}</span>
            <sys-ui-tag v-if="option.disabled" size="sm" tone="warning">{{
                locale === 'en' ? 'Away' : '休假中'
            }}</sys-ui-tag>
            <sys-ui-tag v-else-if="selected" size="sm" tone="success">{{
                locale === 'en' ? 'Assigned' : '已分配'
            }}</sys-ui-tag>
        </template>
    </sys-ui-select>
    <output>{{ locale === 'en' ? 'Reviewer:' : '审核人：' }} @{{ reviewer }}</output>
</template>
