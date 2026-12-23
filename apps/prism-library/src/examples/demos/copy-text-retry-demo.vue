<script setup lang="ts">
import { onBeforeUnmount, onDeactivated, ref } from 'vue';
import { Button as AButton, Input as AInput } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { useI18n, useTextCopy } from '@prism/ui';

const { locale } = useI18n();
const { copy, status } = useTextCopy();
const manualLink = ref('');
let firstAttempt = true;
let request: AbortController | undefined;

/** 模拟分享链接首次读取失败，重试时返回本地示例。 */
async function loadLink() {
    request = new AbortController();
    await mockDelay(500, request.signal);
    if (firstAttempt) {
        firstAttempt = false;
        throw new Error('Link unavailable');
    }
    return 'https://example.org/share/PRISM-2048';
}

/** 只有取到链接却无法写入剪贴板时才显示原文。 */
function showLink(text: string) {
    manualLink.value = text;
}

onDeactivated(() => request?.abort());
onBeforeUnmount(() => request?.abort());
</script>

<template>
    <a-button type="primary" :loading="status === 'pending'" @click="copy(loadLink, showLink)">
        <template v-if="status === 'failed'">{{ locale === 'en' ? 'Retry copy' : '重试复制' }}</template>
        <template v-else>{{ locale === 'en' ? 'Copy share link' : '复制分享链接' }}</template>
    </a-button>
    <span v-if="status === 'failed'" role="alert">
        {{ locale === 'en' ? 'Could not load the link. Try again.' : '链接获取失败，请重试。' }}
    </span>
    <output>
        <template v-if="status === 'pending'">{{ locale === 'en' ? 'Preparing link…' : '正在准备链接…' }}</template>
        <template v-else-if="status === 'copied'">{{ locale === 'en' ? 'Link copied' : '链接已复制' }}</template>
        <template v-else-if="status === 'manual'">{{
            locale === 'en' ? 'Copy the link manually.' : '请手动复制链接。'
        }}</template>
    </output>
    <a-input
        v-if="status === 'manual'"
        readonly
        :value="manualLink"
        :aria-label="locale === 'en' ? 'Share link' : '分享链接'"
    />
</template>
