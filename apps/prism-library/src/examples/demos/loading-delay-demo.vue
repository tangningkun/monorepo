<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button as AButton, Spin as ASpin } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const pending = ref(false);
const elapsed = ref(0);
let timer: ReturnType<typeof setTimeout>;

/** 按指定毫秒数模拟查询，演示耗时不足 300 毫秒时不显示加载提示。 */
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
    <a-button :disabled="pending" @click="simulate(100)">{{ locale === 'en' ? 'Fast query' : '快速查询' }}</a-button>
    <a-button :disabled="pending" @click="simulate(1500)">{{ locale === 'en' ? 'Slow query' : '慢速查询' }}</a-button>
    <output v-if="elapsed && !pending"
        >{{ locale === 'en' ? 'Simulated time:' : '模拟用时：' }} {{ elapsed }} ms</output
    >
    <a-spin :spinning="pending" :delay="300" :tip="locale === 'en' ? 'Looking up records…' : '正在查询记录…'" />
</template>
