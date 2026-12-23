<script setup lang="ts">
import { Button as AButton, Switch as ASwitch } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

defineProps<{ title: string; description: string }>();
const emit = defineEmits<{ reset: [] }>();
const failNext = defineModel<boolean>('failNext', { required: true });
const { locale } = useI18n();
</script>

<template>
    <header class="m-card flex min-w-0 flex-col gap-3 p-4">
        <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 class="m-title break-words">{{ title }}</h1>
            <span class="text-(--m-secondary)">{{ locale === 'en' ? 'Local demo data' : '本地演示数据' }}</span>
        </div>
        <p class="break-words text-(--m-secondary)">{{ description }}</p>
        <div class="flex flex-wrap items-center gap-3">
            <a-button @click="emit('reset')">{{ locale === 'en' ? 'Restore sample' : '还原样本' }}</a-button>
            <label class="inline-flex items-center gap-2">
                <a-switch
                    v-model:checked="failNext"
                    :aria-label="locale === 'en' ? 'Fail next operation' : '下次操作失败'"
                />
                {{ locale === 'en' ? 'Fail next operation' : '下次操作失败' }}
            </label>
        </div>
    </header>
</template>
