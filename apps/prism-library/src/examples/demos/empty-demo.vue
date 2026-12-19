<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiEmpty, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isPinnedOnly = ref(true);
</script>

<template>
    <sys-ui-empty v-if="isPinnedOnly" compact :description="locale === 'en' ? 'No pinned projects' : '没有置顶项目'">
        <template #actions>
            <sys-ui-button variant="text" @click="isPinnedOnly = false">
                {{ locale === 'en' ? 'View all projects' : '查看全部项目' }}
            </sys-ui-button>
        </template>
    </sys-ui-empty>
    <template v-else>
        <output>Prism Web</output>
        <sys-ui-button @click="isPinnedOnly = true">{{ locale === 'en' ? 'Pinned only' : '只看置顶' }}</sys-ui-button>
    </template>
</template>
