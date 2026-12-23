<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const isDialogOpen = useOverlayOpen();
const isPinned = ref(true);

/** 取消置顶前先请求确认，重新置顶则直接生效。 */
function handlePinClick() {
    if (isPinned.value) {
        isDialogOpen.value = true;
    } else {
        isPinned.value = true;
    }
}
</script>

<template>
    <a-button :danger="isPinned" @click="handlePinClick">
        <template v-if="isPinned">{{ locale === 'en' ? 'Unpin project' : '取消置顶' }}</template>
        <template v-else>{{ locale === 'en' ? 'Pin again' : '重新置顶' }}</template>
    </a-button>
    <output>{{ isPinned ? '★' : '☆' }} Prism Web</output>
    <a-modal
        v-model:open="isDialogOpen"
        :title="locale === 'en' ? 'Unpin project?' : '取消置顶项目？'"
        :cancel-text="locale === 'en' ? 'Cancel' : '取消'"
        :ok-text="locale === 'en' ? 'Unpin' : '取消置顶'"
        :ok-button-props="{ danger: true }"
        @ok="
            isPinned = false;
            isDialogOpen = false;
        "
        >{{ locale === 'en' ? 'You can pin Prism Web again.' : '之后仍可重新置顶 Prism Web。' }}</a-modal
    >
</template>
