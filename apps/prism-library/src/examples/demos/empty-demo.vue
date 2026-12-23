<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Empty as AEmpty } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const isPinnedOnly = ref(true);
</script>

<template>
    <a-empty
        v-if="isPinnedOnly"
        :image="AEmpty.PRESENTED_IMAGE_SIMPLE"
        :description="locale === 'en' ? 'No pinned projects' : '没有置顶项目'"
    >
        <div class="flex flex-wrap items-center justify-center gap-2">
            <a-button type="text" @click="isPinnedOnly = false">
                {{ locale === 'en' ? 'View all projects' : '查看全部项目' }}
            </a-button>
        </div>
    </a-empty>
    <template v-else>
        <output>Prism Web</output>
        <a-button @click="isPinnedOnly = true">{{ locale === 'en' ? 'Pinned only' : '只看置顶' }}</a-button>
    </template>
</template>
