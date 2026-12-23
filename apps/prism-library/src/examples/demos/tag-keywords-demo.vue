<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Input as AInput, Tag as ATag } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const keywords = ref(['Vue', 'Vite']);
const draft = ref('');
const canAdd = computed(() => draft.value.trim() && !keywords.value.includes(draft.value.trim()));

/** 去除首尾空白后仅添加非空且不重复的关键词，添加成功才清空输入框。 */
function addKeyword() {
    if (canAdd.value) {
        keywords.value.push(draft.value.trim());
        draft.value = '';
    }
}
</script>

<template>
    <a-input
        v-model:value="draft"
        :maxlength="16"
        :aria-label="locale === 'en' ? 'Keyword' : '关键词'"
        :placeholder="locale === 'en' ? 'New keyword' : '新关键词'"
        @press-enter.prevent="addKeyword"
    />
    <a-button size="small" :disabled="!canAdd" @click="addKeyword">{{ locale === 'en' ? 'Add' : '添加' }}</a-button>
    <a-tag
        v-for="(keyword, index) in keywords"
        :key="keyword"
        class="whitespace-normal! wrap-anywhere"
        closable
        @close="keywords.splice(index, 1)"
    >
        {{ keyword }}
    </a-tag>
</template>
