<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const open = useOverlayOpen();

const reasons = {
    escape: { label: 'Esc 键', labelEn: 'Escape key' },
    mask: { label: '点击遮罩', labelEn: 'Backdrop' },
    button: { label: '按钮', labelEn: 'Button' },
};
const reason = ref<keyof typeof reasons>();
/** 根据 Ant 回传事件区分键盘、按钮和遮罩关闭，供页面展示关闭原因。 */
function recordDismissal(event: Event) {
    reason.value =
        event instanceof KeyboardEvent
            ? 'escape'
            : event.currentTarget instanceof HTMLButtonElement
              ? 'button'
              : 'mask';
}
</script>

<template>
    <a-button @click="open = true">{{ locale === 'en' ? 'View receipt' : '查看收据' }}</a-button>
    <output v-if="reason">
        {{ locale === 'en' ? 'Last dismissal:' : '上次关闭方式：' }}
        {{ locale === 'en' ? reasons[reason].labelEn : reasons[reason].label }}
    </output>
    <a-modal v-model:open="open" :width="360" @cancel="recordDismissal">
        <template #title> {{ locale === 'en' ? 'Receipt' : '收据' }} #1806 </template>
        <div class="flex flex-wrap items-center justify-between gap-2">
            <span>{{ locale === 'en' ? 'Studio pass × 2' : '工作室通票 × 2' }}</span>
            <strong>¥120.00</strong>
        </div>
        <template #footer>
            <a-button
                @click="
                    reason = 'button';
                    open = false;
                "
                >{{ locale === 'en' ? 'Done' : '完成' }}</a-button
            >
        </template>
    </a-modal>
</template>
