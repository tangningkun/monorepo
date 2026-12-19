<script setup lang="ts">
import { useI18n } from '../i18n';
import { onBeforeUnmount, onDeactivated, ref, useId, watch } from 'vue';
import { useBoundValue } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';
import SysUiDialog from './sys-ui-dialog.vue';
import SysUiButton from './sys-ui-button.vue';

const { t } = useI18n();
const props = withDefaults(
    defineProps<{
        open?: boolean;
        defaultOpen?: boolean;
        title?: string;
        message?: string;
        confirmText?: string;
        cancelText?: string;
        closeLabel?: string;
        confirmAction?: (signal: AbortSignal) => void | Promise<void>;
    }>(),
    { defaultOpen: undefined },
);
const emit = defineEmits<{
    'update:open': [open: boolean];
    confirm: [];
    cancel: [];
    'confirm-error': [error: unknown];
}>();
const { value: isDialogOpen, set: setDialogOpen } = useBoundValue('open', () => props.open, props.defaultOpen, false);
const messageId = useId();
const isConfirming = ref(false);
const errorText = ref<string | null>();
let confirmController: AbortController | undefined;
function resetConfirmation() {
    confirmController?.abort();
    confirmController = undefined;
    isConfirming.value = false;
    errorText.value = undefined;
}
watch(isDialogOpen, resetConfirmation, { flush: 'sync' });
onDeactivated(resetConfirmation);
onBeforeUnmount(resetConfirmation);
function closeDialog() {
    if (setDialogOpen(false)) {
        emit('update:open', false);
    }
}
function handleCancel() {
    if (!isConfirming.value) {
        emit('cancel');
    }
    closeDialog();
}
async function handleConfirm() {
    if (isConfirming.value || !isDialogOpen.value) {
        return;
    }
    const controller = new AbortController();
    confirmController = controller;
    isConfirming.value = true;
    errorText.value = undefined;
    try {
        await props.confirmAction?.(controller.signal);
        if (!controller.signal.aborted) {
            emit('confirm');
            closeDialog();
        }
    } catch (error) {
        if (!controller.signal.aborted) {
            errorText.value = error instanceof Error && error.message ? error.message : null;
            emit('confirm-error', error);
        }
    } finally {
        if (confirmController === controller) {
            confirmController = undefined;
            isConfirming.value = false;
        }
    }
}
</script>

<template>
    <sys-ui-dialog
        :open="isDialogOpen"
        :title="title ?? t('ui.confirmAction')"
        :close-label="closeLabel"
        :width="416"
        :aria-describedby="messageId"
        :before-close="() => !isConfirming"
        @update:open="handleCancel"
    >
        <div class="message">
            <slot name="icon"><sys-ui-icon name="info" size="xl" /></slot>
            <div :id="messageId">
                <slot>{{ message }}</slot>
            </div>
        </div>
        <div v-if="errorText !== undefined" class="error" role="alert">{{ errorText ?? t('ui.failed') }}</div>
        <template #footer>
            <sys-ui-button autofocus :disabled="isConfirming" @click="handleCancel">{{
                cancelText ?? t('ui.cancel')
            }}</sys-ui-button>
            <sys-ui-button variant="danger" :loading="isConfirming" @click="handleConfirm">{{
                confirmText ?? t('ui.confirm')
            }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>

<style scoped lang="scss">
.message {
    display: flex;
    align-items: flex-start;
    gap: 12px;

    .m-icon {
        color: var(--m-orange);
    }
}

.error {
    margin-top: 12px;
    color: var(--m-negative);
}
</style>
