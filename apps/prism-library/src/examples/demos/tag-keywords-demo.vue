<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiButton, SysUiInput, SysUiTag, useI18n } from '@prism/ui';

const { locale } = useI18n();
const keywords = ref(['Vue', 'Vite']);
const draft = ref('');
const canAdd = computed(() => draft.value.trim() && !keywords.value.includes(draft.value.trim()));

function addKeyword() {
    if (canAdd.value) {
        keywords.value.push(draft.value.trim());
        draft.value = '';
    }
}
</script>

<template>
    <sys-ui-input
        v-model="draft"
        :max-length="16"
        :aria-label="locale === 'en' ? 'Keyword' : '关键词'"
        :placeholder="locale === 'en' ? 'New keyword' : '新关键词'"
        @enter.prevent="addKeyword"
    />
    <sys-ui-button size="sm" :disabled="!canAdd" @click="addKeyword">{{
        locale === 'en' ? 'Add' : '添加'
    }}</sys-ui-button>
    <sys-ui-tag v-for="(keyword, index) in keywords" :key="keyword" closable @close="keywords.splice(index, 1)">
        {{ keyword }}
    </sys-ui-tag>
</template>

<style scoped lang="scss">
.sys-ui-tag {
    overflow-wrap: anywhere;
}
</style>
