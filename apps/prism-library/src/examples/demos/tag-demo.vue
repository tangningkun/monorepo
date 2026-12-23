<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Tag as ATag } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const TAGS = [
    { color: 'blue', label: '设计', labelEn: 'Design' },
    { color: 'success', label: '开发', labelEn: 'Development' },
    { color: 'warning', label: '测试', labelEn: 'Testing' },
] as const;
const { locale } = useI18n();
const activeTags = ref([...TAGS]);
</script>

<template>
    <a-tag
        v-for="(tag, index) in activeTags"
        :key="tag.label"
        :color="tag.color"
        closable
        @close="activeTags.splice(index, 1)"
    >
        {{ locale === 'en' ? tag.labelEn : tag.label }}
    </a-tag>
    <a-button size="small" :disabled="activeTags.length === TAGS.length" @click="activeTags = [...TAGS]">
        {{ locale === 'en' ? 'Restore tags' : '恢复标签' }}
    </a-button>
</template>
