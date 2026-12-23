<script setup lang="ts">
import { ref, computed } from 'vue';
import { TreeSelect as ATreeSelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const folders = computed(() => [
    {
        value: 'shared',
        title: locale.value === 'en' ? 'Shared' : '共享空间',
        children: [
            { value: 'briefs', title: locale.value === 'en' ? 'Briefs' : '需求文档' },
            { value: 'archive', title: locale.value === 'en' ? 'Archive (read-only)' : '归档（只读）', disabled: true },
        ],
    },
    { value: 'personal', title: locale.value === 'en' ? 'Personal' : '个人空间' },
]);
const folder = ref('briefs');
</script>

<template>
    <a-tree-select
        v-model:value="folder"
        class="w-full"
        :tree-data="folders"
        :aria-label="locale === 'en' ? 'Save to' : '保存位置'"
        :placeholder="locale === 'en' ? 'Choose a folder' : '选择文件夹'"
        allow-clear
    >
        <template #title="{ disabled, title }">
            <span v-if="disabled" aria-hidden="true">🔒</span>
            {{ title }}
        </template>
    </a-tree-select>
    <output>{{ locale === 'en' ? 'Folder key:' : '文件夹标识：' }} {{ folder ?? '—' }}</output>
</template>
