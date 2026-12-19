<script setup lang="ts">
import { ref } from 'vue';
import { SysUiSwitch, useI18n } from '@prism/ui';

const { locale } = useI18n();
const quiet = ref(false);
const sound = ref(true);
</script>

<template>
    <sys-ui-switch v-model="quiet">{{ locale === 'en' ? 'Do not disturb' : '免打扰' }}</sys-ui-switch>
    <sys-ui-switch v-model="sound" :disabled="quiet">{{ locale === 'en' ? 'Alert sounds' : '提示音' }}</sys-ui-switch>
    <output>
        <template v-if="quiet">{{ locale === 'en' ? 'Alerts paused' : '已暂停通知' }}</template>
        <template v-else-if="sound">{{ locale === 'en' ? 'Banner and sound' : '横幅和声音' }}</template>
        <template v-else>{{ locale === 'en' ? 'Banner only' : '仅横幅' }}</template>
    </output>
</template>
