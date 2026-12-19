<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiDrawer, SysUiButton, SysUiTextarea, SysUiMessage } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = ref(false);
const draft = ref('');
const blocked = ref(false);
function beforeClose() {
    blocked.value = !!draft.value.trim();
    return !blocked.value;
}
</script>

<template>
    <sys-ui-button @click="open = true">{{ label('撰写备注', 'Write a note') }}</sys-ui-button>
    <sys-ui-drawer
        v-model:open="open"
        :title="label('交接备注', 'Handover notes')"
        :before-close="beforeClose"
        @closed="
            draft = '';
            blocked = false;
        "
    >
        <sys-ui-textarea
            v-model="draft"
            :aria-label="label('备注', 'Notes')"
            :placeholder="label('输入后按 Esc', 'Type and press Escape')"
        />
        <sys-ui-message v-if="blocked" tone="error" :duration="0" :closable="false">{{
            label('备注尚未保存。清空内容或选择放弃。', 'Unsaved note. Clear the text or discard it.')
        }}</sys-ui-message>
        <template #footer
            ><sys-ui-button variant="danger" @click="open = false">{{
                label('放弃备注', 'Discard note')
            }}</sys-ui-button></template
        >
    </sys-ui-drawer>
</template>
