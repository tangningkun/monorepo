<script setup lang="ts">
import { ref, watch } from 'vue';
import { Button as AButton, Input as AInput } from 'ant-design-vue';
import { useI18n, useTextCopy } from '@prism/ui';

const { locale } = useI18n();
const { copy, reset, status } = useTextCopy();
const note = ref(locale.value === 'en' ? 'Check the release checklist' : '核对发布清单');
const noteRef = ref<{ focus(): void; select(): void }>();
watch(note, reset);

/** 写入受限时把焦点还给输入框，选中备注供手动复制。 */
function selectNote() {
    noteRef.value?.focus();
    noteRef.value?.select();
}
</script>

<template>
    <a-input
        ref="noteRef"
        v-model:value="note"
        allow-clear
        :aria-label="locale === 'en' ? 'Handover note' : '交接备注'"
    />
    <a-button :disabled="!note.trim()" :loading="status === 'pending'" @click="copy(note, selectNote)">
        {{ locale === 'en' ? 'Copy note' : '复制备注' }}
    </a-button>
    <output>
        <template v-if="status === 'copied'">{{ locale === 'en' ? 'Note copied' : '备注已复制' }}</template>
        <template v-else-if="status === 'manual'">{{
            locale === 'en' ? 'Copy the selected note manually.' : '请手动复制已选中的备注。'
        }}</template>
    </output>
</template>
