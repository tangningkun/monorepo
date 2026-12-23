<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const syncing = ref(false);
const revision = ref(1);
let timer: ReturnType<typeof setTimeout>;

/** 模拟草稿同步，等待期间显示加载状态，完成后将版本号加一。 */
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
    <a-button type="primary" :loading="syncing" @click="sync">
        <template #icon><prism-icon name="refresh" size="sm" /></template>
        <template v-if="syncing">{{ locale === 'en' ? 'Syncing…' : '同步中…' }}</template>
        <template v-else>{{ locale === 'en' ? 'Sync draft' : '同步草稿' }}</template>
    </a-button>
    <output>{{ locale === 'en' ? 'Revision:' : '版本：' }} {{ revision }}</output>
</template>
