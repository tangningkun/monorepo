<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiConfirmDialog, useI18n } from '@prism/ui';

const { locale } = useI18n();
const open = ref(false);
const running = ref(false);
const stopped = ref(false);
const copies = ref(0);

async function copyFolder(signal: AbortSignal) {
    running.value = true;
    stopped.value = false;
    try {
        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(resolve, 3000);
            signal.addEventListener(
                'abort',
                () => {
                    clearTimeout(timer);
                    stopped.value = true;
                    reject(signal.reason);
                },
                { once: true },
            );
        });
    } finally {
        running.value = false;
    }
}
</script>

<template>
    <sys-ui-button @click="open = true">{{ locale === 'en' ? 'Copy folder' : '复制文件夹' }}</sys-ui-button>
    <output>
        <template v-if="stopped">{{ locale === 'en' ? 'Copy stopped.' : '已停止复制。' }}</template>
        {{ locale === 'en' ? 'Completed copies:' : '已完成的副本：' }} {{ copies }}
    </output>
    <sys-ui-confirm-dialog
        v-model:open="open"
        :title="locale === 'en' ? 'Copy the whole folder?' : '复制整个文件夹？'"
        :confirm-text="locale === 'en' ? 'Copy' : '复制'"
        :confirm-action="copyFolder"
        @confirm="copies++"
    >
        <template v-if="running">
            <span role="status">{{ locale === 'en' ? 'Copying…' : '复制中…' }}</span>
            <sys-ui-button variant="text" @click="open = false">{{
                locale === 'en' ? 'Stop copying' : '停止复制'
            }}</sys-ui-button>
        </template>
        <template v-else>{{
            locale === 'en' ? 'The copy will include all subfolders.' : '副本将包含所有子文件夹。'
        }}</template>
    </sys-ui-confirm-dialog>
</template>
