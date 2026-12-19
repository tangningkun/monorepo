<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiConfirmDialog, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isDialogOpen = ref(false);
const isPinned = ref(true);

function handlePinClick() {
    if (isPinned.value) {
        isDialogOpen.value = true;
    } else {
        isPinned.value = true;
    }
}
</script>

<template>
    <sys-ui-button :variant="isPinned ? 'danger' : 'default'" @click="handlePinClick">
        <template v-if="isPinned">{{ locale === 'en' ? 'Unpin project' : '取消置顶' }}</template>
        <template v-else>{{ locale === 'en' ? 'Pin again' : '重新置顶' }}</template>
    </sys-ui-button>
    <output>{{ isPinned ? '★' : '☆' }} Prism Web</output>
    <sys-ui-confirm-dialog
        v-model:open="isDialogOpen"
        :title="locale === 'en' ? 'Unpin project?' : '取消置顶项目？'"
        :message="locale === 'en' ? 'You can pin Prism Web again.' : '之后仍可重新置顶 Prism Web。'"
        :confirm-text="locale === 'en' ? 'Unpin' : '取消置顶'"
        @confirm="isPinned = false"
    />
</template>
