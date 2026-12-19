<script setup lang="ts">
import { computed, ref } from 'vue';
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

function sendMessage() {
    if (host) {
        host.notify(message.value);
    } else {
        messagePreview.value = message.value;
    }
}
</script>

<template>
    <form class="m-card workbench-panel" @submit.prevent="sendMessage">
        <h2 class="m-title">{{ t('debug.title') }}</h2>
        <p>{{ t(host ? 'debug.hint' : 'debug.standalone') }}</p>
        <label for="workbench-message">{{ t('debug.label') }}</label>
        <input id="workbench-message" v-model.trim="message" class="m-input" maxlength="100" required />
        <button class="m-button" :disabled="!message" type="submit">
            {{ t(host ? 'debug.send' : 'debug.preview') }}
        </button>
        <p v-if="messagePreview" role="status">{{ messagePreview }}</p>
    </form>
</template>
