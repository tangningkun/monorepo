<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiDialog, SysUiSwitch, useI18n } from '@prism/ui';

const { locale } = useI18n();
const preferencesOpen = ref(false);
const helpOpen = ref(false);
const offline = ref(false);
</script>

<template>
    <sys-ui-button @click="preferencesOpen = true">{{
        locale === 'en' ? 'Reading preferences' : '阅读偏好'
    }}</sys-ui-button>
    <output>{{
        offline
            ? locale === 'en'
                ? 'Offline copies on'
                : '已启用离线副本'
            : locale === 'en'
              ? 'Online only'
              : '仅在线阅读'
    }}</output>
    <sys-ui-dialog v-model:open="preferencesOpen" :title="locale === 'en' ? 'Reading preferences' : '阅读偏好'">
        <div class="m-panel-heading">
            <sys-ui-switch v-model="offline">{{
                locale === 'en' ? 'Keep offline copies' : '保留离线副本'
            }}</sys-ui-switch>
            <sys-ui-button variant="text" @click="helpOpen = true">{{
                locale === 'en' ? 'How it works' : '了解详情'
            }}</sys-ui-button>
        </div>
        <sys-ui-dialog v-model:open="helpOpen" :title="locale === 'en' ? 'Offline reading' : '离线阅读'" :width="320">
            {{
                locale === 'en'
                    ? 'Saved articles stay available without a connection. Images use extra storage.'
                    : '无网络时仍可阅读已保存的文章，图片会占用额外的存储空间。'
            }}
            <template #footer="{ close }">
                <sys-ui-button autofocus @click="close()">{{ locale === 'en' ? 'Got it' : '知道了' }}</sys-ui-button>
            </template>
        </sys-ui-dialog>
        <template #footer="{ close }">
            <sys-ui-button variant="primary" @click="close()">{{ locale === 'en' ? 'Done' : '完成' }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>
