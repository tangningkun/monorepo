<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Modal as AModal, Switch as ASwitch } from 'ant-design-vue';
import { useDialogFocus, useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const preferencesOpen = useOverlayOpen();
const helpOpen = useOverlayOpen();
const preference = ref<{ focus(): void }>();
const acknowledge = ref<{ $el: HTMLButtonElement }>();
const restorePreferences = useDialogFocus(
    () => preferencesOpen.value,
    () => {
        preference.value?.focus();
        return !!preference.value;
    },
);
const restoreHelp = useDialogFocus(
    () => helpOpen.value,
    () => {
        acknowledge.value?.$el.focus();
        return !!acknowledge.value;
    },
);
const offline = ref(false);
</script>

<template>
    <a-button @click="preferencesOpen = true">{{ locale === 'en' ? 'Reading preferences' : '阅读偏好' }}</a-button>
    <output>{{
        offline
            ? locale === 'en'
                ? 'Offline copies on'
                : '已启用离线副本'
            : locale === 'en'
              ? 'Online only'
              : '仅在线阅读'
    }}</output>
    <a-modal
        v-model:open="preferencesOpen"
        destroy-on-close
        transition-name=""
        :focus-trigger-after-close="false"
        :after-close="restorePreferences"
        :title="locale === 'en' ? 'Reading preferences' : '阅读偏好'"
    >
        <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="inline-flex items-center gap-2"
                ><a-switch ref="preference" v-model:checked="offline" />{{
                    locale === 'en' ? 'Keep offline copies' : '保留离线副本'
                }}</label
            >
            <a-button type="text" @click="helpOpen = true">{{
                locale === 'en' ? 'How it works' : '了解详情'
            }}</a-button>
        </div>
        <a-modal
            v-model:open="helpOpen"
            destroy-on-close
            :focus-trigger-after-close="false"
            :after-close="restoreHelp"
            :title="locale === 'en' ? 'Offline reading' : '离线阅读'"
            :width="320"
        >
            {{
                locale === 'en'
                    ? 'Saved articles stay available without a connection. Images use extra storage.'
                    : '无网络时仍可阅读已保存的文章，图片会占用额外的存储空间。'
            }}
            <template #footer>
                <a-button ref="acknowledge" @click="helpOpen = false">{{
                    locale === 'en' ? 'Got it' : '知道了'
                }}</a-button>
            </template>
        </a-modal>
        <template #footer>
            <a-button type="primary" @click="preferencesOpen = false">{{ locale === 'en' ? 'Done' : '完成' }}</a-button>
        </template>
    </a-modal>
</template>
