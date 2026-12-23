<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const open = useOverlayOpen(cancel);
const running = ref(false);
const stopped = ref(false);
const copies = ref(0);

let timer: ReturnType<typeof setTimeout>;
/** 模拟一次可取消的复制，仅在完成后增加计数并关闭对话框。 */
function copyFolder() {
    if (running.value) {
        return;
    }
    running.value = true;
    stopped.value = false;
    timer = setTimeout(() => {
        running.value = false;
        copies.value++;
        open.value = false;
    }, 3000);
}
/** 取消或卸载时中止未完成的复制，防止延迟写入结果。 */
function cancel() {
    if (!running.value) {
        return;
    }
    clearTimeout(timer);
    running.value = false;
    stopped.value = true;
}
</script>

<template>
    <a-button @click="open = true">{{ locale === 'en' ? 'Copy folder' : '复制文件夹' }}</a-button>
    <output>
        <template v-if="stopped">{{ locale === 'en' ? 'Copy stopped.' : '已停止复制。' }}</template>
        {{ locale === 'en' ? 'Completed copies:' : '已完成的副本：' }} {{ copies }}
    </output>
    <a-modal
        v-model:open="open"
        :title="locale === 'en' ? 'Copy the whole folder?' : '复制整个文件夹？'"
        :cancel-text="running ? (locale === 'en' ? 'Stop copying' : '停止复制') : locale === 'en' ? 'Cancel' : '取消'"
        :ok-text="locale === 'en' ? 'Copy' : '复制'"
        :confirm-loading="running"
        @ok="copyFolder"
        @cancel="cancel"
    >
        <template v-if="running">
            <span role="status">{{ locale === 'en' ? 'Copying…' : '复制中…' }}</span>
        </template>
        <template v-else>{{
            locale === 'en' ? 'The copy will include all subfolders.' : '副本将包含所有子文件夹。'
        }}</template>
    </a-modal>
</template>
