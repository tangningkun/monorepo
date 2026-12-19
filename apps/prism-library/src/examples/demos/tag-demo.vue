<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiTag, useI18n } from '@prism/ui';

const TAGS = [
    { tone: 'primary', label: '设计', labelEn: 'Design' },
    { tone: 'success', label: '开发', labelEn: 'Development' },
    { tone: 'warning', label: '测试', labelEn: 'Testing' },
] as const;
const { locale } = useI18n();
const activeTags = ref([...TAGS]);
</script>

<template>
    <sys-ui-tag
        v-for="(tag, index) in activeTags"
        :key="tag.label"
        :tone="tag.tone"
        closable
        @close="activeTags.splice(index, 1)"
    >
        {{ locale === 'en' ? tag.labelEn : tag.label }}
    </sys-ui-tag>
    <sys-ui-button size="sm" :disabled="activeTags.length === TAGS.length" @click="activeTags = [...TAGS]">
        {{ locale === 'en' ? 'Restore tags' : '恢复标签' }}
    </sys-ui-button>
</template>
