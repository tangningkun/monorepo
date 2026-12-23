<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Empty as AEmpty, Input as AInput } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const query = ref('React');
const tools = ['Vue', 'Vite', 'Pinia'];
const matches = computed(() => tools.filter((name) => name.toLowerCase().includes(query.value.trim().toLowerCase())));
</script>

<template>
    <a-input
        v-model:value="query"
        type="search"
        :aria-label="locale === 'en' ? 'Find a tool' : '搜索工具'"
        :placeholder="locale === 'en' ? 'Find a tool' : '搜索工具'"
        allow-clear
    />
    <output v-if="matches.length">{{ matches.join(' · ') }}</output>
    <a-empty v-else class="min-w-0 wrap-anywhere" :image="AEmpty.PRESENTED_IMAGE_SIMPLE">
        <template #description>{{
            locale === 'en' ? `No tools match “${query}”` : `没有匹配“${query}”的工具`
        }}</template>
        <div class="flex flex-wrap items-center justify-center gap-2">
            <a-button size="small" type="text" @click="query = 'V'">{{
                locale === 'en' ? 'Try “V”' : '试试“V”'
            }}</a-button>
        </div>
    </a-empty>
</template>
