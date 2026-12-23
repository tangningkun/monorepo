<script setup lang="ts">
import { ref, watch } from 'vue';
import { Alert as AAlert, Button as AButton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const isVisible = ref(true);
const noticeRef = ref<HTMLElement>();
const restoreRef = ref<{ focus(): void }>();

watch(
    isVisible,
    (visible) => {
        if (visible) {
            noticeRef.value?.focus();
        } else {
            restoreRef.value?.focus();
        }
    },
    { flush: 'post' },
);
</script>

<template>
    <div v-if="isVisible" ref="noticeRef" class="w-full" tabindex="-1">
        <a-alert
            class="motion-reduce:transition-none! [&_button:focus-visible]:outline-2!"
            banner
            type="info"
            role="status"
            :message="
                locale === 'en'
                    ? 'Reports will be read-only during maintenance on Sunday, 02:00–03:00.'
                    : '本周日 02:00–03:00 维护期间，报表仅可查看。'
            "
            :close-text="locale === 'en' ? 'Dismiss' : '知道了'"
            :after-close="() => (isVisible = false)"
        />
    </div>
    <a-button v-else ref="restoreRef" @click="isVisible = true">
        {{ locale === 'en' ? 'Show notice again' : '重新显示公告' }}
    </a-button>
</template>
