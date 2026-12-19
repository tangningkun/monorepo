<script setup lang="ts">
import { ref } from 'vue';
import { SysUiIcon, SysUiTreeSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const folders: Option[] = [
    {
        value: 'shared',
        label: '共享空间',
        labelEn: 'Shared',
        children: [
            { value: 'briefs', label: '需求文档', labelEn: 'Briefs' },
            { value: 'archive', label: '归档（只读）', labelEn: 'Archive (read-only)', disabled: true },
        ],
    },
    { value: 'personal', label: '个人空间', labelEn: 'Personal' },
];
const { locale } = useI18n();
const folder = ref<OptionKey | null>('briefs');
</script>

<template>
    <sys-ui-tree-select
        v-model="folder"
        :options="folders"
        :aria-label="locale === 'en' ? 'Save to' : '保存位置'"
        :placeholder="locale === 'en' ? 'Choose a folder' : '选择文件夹'"
        clearable
    >
        <template #node="{ option, label }">
            <sys-ui-icon v-if="option.disabled" name="lock" size="xs" />
            {{ label }}
        </template>
    </sys-ui-tree-select>
    <output>{{ locale === 'en' ? 'Folder key:' : '文件夹标识：' }} {{ folder ?? '—' }}</output>
</template>
