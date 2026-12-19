<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiButton, SysUiEmpty, SysUiIcon, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const query = ref('React');
const tools = ['Vue', 'Vite', 'Pinia'];
const matches = computed(() => tools.filter((name) => name.toLowerCase().includes(query.value.trim().toLowerCase())));
</script>

<template>
    <sys-ui-input
        v-model="query"
        type="search"
        :aria-label="locale === 'en' ? 'Find a tool' : '搜索工具'"
        :placeholder="locale === 'en' ? 'Find a tool' : '搜索工具'"
        clearable
    />
    <output v-if="matches.length">{{ matches.join(' · ') }}</output>
    <sys-ui-empty v-else compact>
        <template #image><sys-ui-icon name="search" size="xl" /></template>
        {{ locale === 'en' ? `No tools match “${query}”` : `没有匹配“${query}”的工具` }}
        <template #actions>
            <sys-ui-button size="sm" variant="text" @click="query = 'V'">{{
                locale === 'en' ? 'Try “V”' : '试试“V”'
            }}</sys-ui-button>
        </template>
    </sys-ui-empty>
</template>

<style scoped lang="scss">
.sys-ui-empty {
    overflow-wrap: anywhere;
}
</style>
