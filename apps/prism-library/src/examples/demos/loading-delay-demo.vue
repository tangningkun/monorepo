<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { SysUiButton, SysUiLoading, useI18n } from '@prism/ui';

const { locale } = useI18n();
const pending = ref(false);
const elapsed = ref(0);
let timer: ReturnType<typeof setTimeout>;

function simulate(duration: number) {
    pending.value = true;
    timer = setTimeout(() => {
        elapsed.value = duration;
        pending.value = false;
    }, duration);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <sys-ui-button :disabled="pending" @click="simulate(100)">{{
        locale === 'en' ? 'Fast query' : '快速查询'
    }}</sys-ui-button>
    <sys-ui-button :disabled="pending" @click="simulate(1500)">{{
        locale === 'en' ? 'Slow query' : '慢速查询'
    }}</sys-ui-button>
    <output v-if="elapsed && !pending"
        >{{ locale === 'en' ? 'Simulated time:' : '模拟用时：' }} {{ elapsed }} ms</output
    >
    <sys-ui-loading :active="pending" :delay="300" :text="locale === 'en' ? 'Looking up records…' : '正在查询记录…'" />
</template>
