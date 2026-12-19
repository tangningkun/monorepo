<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiDialog, SysUiIcon, useI18n, type DialogCloseReason } from '@prism/ui';

const { locale } = useI18n();
const open = ref(false);
const reason = ref<DialogCloseReason>();
const reasons = {
    escape: { label: 'Esc 键', labelEn: 'Escape key' },
    mask: { label: '点击遮罩', labelEn: 'Backdrop' },
    button: { label: '按钮', labelEn: 'Button' },
    external: { label: '外部更新', labelEn: 'External update' },
};
</script>

<template>
    <sys-ui-button @click="open = true">{{ locale === 'en' ? 'View receipt' : '查看收据' }}</sys-ui-button>
    <output v-if="reason">
        {{ locale === 'en' ? 'Last dismissal:' : '上次关闭方式：' }}
        {{ locale === 'en' ? reasons[reason].labelEn : reasons[reason].label }}
    </output>
    <sys-ui-dialog
        v-model:open="open"
        :title="locale === 'en' ? 'Receipt' : '收据'"
        :width="360"
        @close="reason = $event"
    >
        <template #header>
            <sys-ui-icon name="mdi:wallet-outline" />
            {{ locale === 'en' ? 'Receipt' : '收据' }} #1806
        </template>
        <div class="m-panel-heading">
            <span>{{ locale === 'en' ? 'Studio pass × 2' : '工作室通票 × 2' }}</span>
            <strong>¥120.00</strong>
        </div>
        <template #footer="{ close }">
            <sys-ui-button @click="close()">{{ locale === 'en' ? 'Done' : '完成' }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>
