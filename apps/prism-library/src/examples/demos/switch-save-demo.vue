<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Switch as ASwitch } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const digest = ref(false);
const saving = ref(false);
let timer: ReturnType<typeof setTimeout>;

/** 模拟异步保存每周摘要偏好，保存完成后才更新开关状态。 */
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
    <label class="inline-flex items-center gap-2"
        ><a-switch :checked="digest" :loading="saving" @update:checked="savePreference(Boolean($event))" />{{
            locale === 'en' ? 'Weekly digest' : '每周摘要'
        }}</label
    >
    <output>
        <template v-if="saving">{{ locale === 'en' ? 'Saving…' : '保存中…' }}</template>
        <template v-else-if="digest">{{ locale === 'en' ? 'Subscribed' : '已订阅' }}</template>
        <template v-else>{{ locale === 'en' ? 'Not subscribed' : '未订阅' }}</template>
    </output>
</template>
