<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { SysUiSwitch, useI18n } from '@prism/ui';

const { locale } = useI18n();
const digest = ref(false);
const saving = ref(false);
let timer: ReturnType<typeof setTimeout>;

function savePreference(enabled: boolean) {
    saving.value = true;
    timer = setTimeout(() => {
        digest.value = enabled;
        saving.value = false;
    }, 1000);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <sys-ui-switch :model-value="digest" :loading="saving" @update:model-value="savePreference">
        {{ locale === 'en' ? 'Weekly digest' : '每周摘要' }}
    </sys-ui-switch>
    <output>
        <template v-if="saving">{{ locale === 'en' ? 'Saving…' : '保存中…' }}</template>
        <template v-else-if="digest">{{ locale === 'en' ? 'Subscribed' : '已订阅' }}</template>
        <template v-else>{{ locale === 'en' ? 'Not subscribed' : '未订阅' }}</template>
    </output>
</template>
