<script setup lang="ts">
import { ref } from 'vue';
import { Alert as AAlert, Button as AButton, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const open = useOverlayOpen(cancel);
const running = ref(false);
const failed = ref(false);
const revision = ref(1);

/** 打开发布确认框并重置失败标记，让本轮首次发布仍模拟失败。 */
function requestPublish() {
    failed.value = false;
    open.value = true;
}

let timer: ReturnType<typeof setTimeout>;
/** 首次发布模拟失败并保留弹窗，重试成功才递增版本号。 */
function publish() {
    if (running.value) {
        return;
    }
    running.value = true;

    timer = setTimeout(() => {
        running.value = false;
        if (!failed.value) {
            failed.value = true;
            return;
        }
        revision.value++;
        open.value = false;
    }, 800);
}
/** 用户取消或离开页面时停止发布计时，不改变当前版本。 */
function cancel() {
    if (!running.value) {
        return;
    }
    clearTimeout(timer);
    running.value = false;
}
</script>

<template>
    <a-button @click="requestPublish">{{ locale === 'en' ? 'Publish revision' : '发布新版本' }}</a-button>
    <output>{{ locale === 'en' ? 'Published revision:' : '已发布版本：' }} {{ revision }}</output>
    <a-modal
        v-model:open="open"
        :title="locale === 'en' ? 'Publish changes?' : '发布变更？'"
        :cancel-text="locale === 'en' ? 'Cancel' : '取消'"
        :ok-text="failed ? (locale === 'en' ? 'Retry' : '重试') : locale === 'en' ? 'Publish' : '发布'"
        :confirm-loading="running"
        @ok="publish"
        @cancel="cancel"
    >
        {{ locale === 'en' ? 'This replaces the published revision.' : '本次发布将替换线上版本。' }}
        <a-alert
            v-if="failed && !running"
            class="mt-2"
            type="error"
            :message="locale === 'en' ? 'Connection interrupted. Please retry.' : '连接中断，请重试。'"
    /></a-modal>
</template>
