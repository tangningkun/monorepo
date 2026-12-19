<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { SysUiButton, SysUiIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const syncing = ref(false);
const revision = ref(1);
let timer: ReturnType<typeof setTimeout>;

function sync() {
    syncing.value = true;
    timer = setTimeout(() => {
        revision.value++;
        syncing.value = false;
    }, 1200);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <sys-ui-button variant="primary" :loading="syncing" @click="sync">
        <template #icon><sys-ui-icon name="refresh" size="sm" /></template>
        <template v-if="syncing">{{ locale === 'en' ? 'Syncing…' : '同步中…' }}</template>
        <template v-else>{{ locale === 'en' ? 'Sync draft' : '同步草稿' }}</template>
    </sys-ui-button>
    <output>{{ locale === 'en' ? 'Revision:' : '版本：' }} {{ revision }}</output>
</template>
