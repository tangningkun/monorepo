<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiDialog, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const open = ref(false);
const draft = ref('');
const showWarning = ref(false);

function canClose() {
    showWarning.value = !!draft.value.trim();
    return !showWarning.value;
}

function resetDraft() {
    draft.value = '';
    showWarning.value = false;
}
</script>

<template>
    <sys-ui-button @click="open = true">{{ locale === 'en' ? 'Write a note' : '写便签' }}</sys-ui-button>
    <sys-ui-dialog
        v-model:open="open"
        :title="locale === 'en' ? 'Scratch note' : '临时便签'"
        :before-close="canClose"
        @closed="resetDraft"
    >
        <sys-ui-input
            v-model="draft"
            :aria-label="locale === 'en' ? 'Note' : '便签内容'"
            :placeholder="locale === 'en' ? 'Type a note, then try Esc' : '输入内容后试试按 Esc'"
            autofocus
            @input="showWarning = false"
        />
        <p v-if="showWarning" role="alert">
            {{ locale === 'en' ? 'Closing will discard this note.' : '关闭将丢弃便签内容。' }}
        </p>
        <template #footer="{ close }">
            <template v-if="showWarning">
                <sys-ui-button @click="showWarning = false">{{
                    locale === 'en' ? 'Keep editing' : '继续编辑'
                }}</sys-ui-button>
                <sys-ui-button variant="danger" @click="open = false">{{
                    locale === 'en' ? 'Discard' : '丢弃'
                }}</sys-ui-button>
            </template>
            <sys-ui-button v-else @click="close()">{{ locale === 'en' ? 'Close' : '关闭' }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>
