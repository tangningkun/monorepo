<script setup lang="ts">
import { computed, ref } from 'vue';
import AButton from 'ant-design-vue/es/button';
import AInput from 'ant-design-vue/es/input';
import { useMicro } from '@prism/micro';
import { useI18n } from '@prism/ui';

const { host } = useMicro();
const { t } = useI18n();
// 示例默认值可随界面语言切换；用户编辑过的消息（包括清空）保持原文。
const messageDraft = ref<string>();
const message = computed({
    get: () => messageDraft.value ?? t('debug.message'),
    set: (value: string) => {
        messageDraft.value = value;
    },
});
const messagePreview = ref('');

/** 将非空消息交给宿主通知；独立运行时仅在本页预览。 */
function sendMessage() {
    const text = message.value.trim();
    if (!text) {
        return;
    }
    if (host) {
        host.notify(text);
    } else {
        messagePreview.value = text;
    }
}
</script>

<template>
    <form class="m-card workbench-panel" @submit.prevent="sendMessage">
        <h2 class="m-title">{{ t('debug.title') }}</h2>
        <p>{{ t(host ? 'debug.hint' : 'debug.standalone') }}</p>
        <label for="workbench-message">{{ t('debug.label') }}</label>
        <a-input id="workbench-message" v-model:value="message" :maxlength="100" required />
        <a-button type="primary" :disabled="!message.trim()" html-type="submit">
            {{ t(host ? 'debug.send' : 'debug.preview') }}
        </a-button>
        <p v-if="messagePreview" role="status">{{ messagePreview }}</p>
    </form>
</template>

<style scoped lang="scss">
.workbench-panel > .ant-input {
    display: block;
    margin: 10px 0 16px;
    width: min(440px, 100%);
}
</style>
