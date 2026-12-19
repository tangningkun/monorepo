<script setup lang="ts">
import { useI18n } from '../i18n';
import { nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, useId, watch } from 'vue';
import type { DialogCloseReason } from '../core/types';
import { useBoundValue } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
const props = withDefaults(
    defineProps<{
        open?: boolean;
        defaultOpen?: boolean;
        title: string;
        width?: number | string;
        closeOnMask?: boolean;
        closeLabel?: string;
        beforeClose?: (reason: DialogCloseReason) => boolean | Promise<boolean>;
    }>(),
    { defaultOpen: undefined, width: 480, closeOnMask: true },
);
const emit = defineEmits<{
    'update:open': [open: boolean];
    open: [];
    close: [reason: DialogCloseReason];
    closed: [];
    'close-error': [error: unknown];
}>();
const { value: isDialogOpen, set: setDialogOpen } = useBoundValue('open', () => props.open, props.defaultOpen, false);
const titleId = useId();
const dialogRef = ref<HTMLDialogElement>();
const isClosing = ref(false);
let closeGeneration = 0;
let isInactive = false;
let isMaskPressed = false;
let closeReason: DialogCloseReason = 'external';
let previouslyFocusedElement: HTMLElement | null = null;

async function requestClose(source: DialogCloseReason) {
    if (isClosing.value || !dialogRef.value?.open) {
        return;
    }
    const requestGeneration = closeGeneration;
    isClosing.value = true;
    try {
        if (props.beforeClose && !(await props.beforeClose(source))) {
            return;
        }
        if (requestGeneration === closeGeneration && setDialogOpen(false)) {
            closeReason = source;
            emit('update:open', false);
            await nextTick();
            closeReason = 'external';
        }
    } catch (error) {
        if (requestGeneration === closeGeneration) {
            emit('close-error', error);
        }
    } finally {
        if (requestGeneration === closeGeneration) {
            isClosing.value = false;
        }
    }
}
function dismissDialog() {
    closeGeneration++;
    isClosing.value = false;
    dialogRef.value?.close();
    const focusTarget = previouslyFocusedElement;
    previouslyFocusedElement = null;
    if (focusTarget) {
        // 多层窗口在同一个更新周期关闭时，等待浏览器解除底层 inert。
        nextTick(() => {
            if (
                focusTarget.isConnected &&
                !dialogRef.value?.open &&
                focusTarget.ownerDocument.activeElement === focusTarget.ownerDocument.body
            ) {
                focusTarget.focus({ preventScroll: true });
            }
        });
    }
}
function syncDialogVisibility() {
    const dialogElement = dialogRef.value;
    if (isInactive || !dialogElement?.isConnected || isDialogOpen.value === dialogElement.open) {
        return;
    }
    if (isDialogOpen.value) {
        const current = dialogElement.ownerDocument.activeElement;
        previouslyFocusedElement = current instanceof HTMLElement ? current : null;
        dialogElement.showModal();
        emit('open');
    } else {
        dismissDialog();
        emit('close', closeReason);
        emit('closed');
    }
}
function handleDeactivate() {
    isInactive = true;
    if (dialogRef.value?.open) {
        dismissDialog();
        if (setDialogOpen(false)) {
            emit('update:open', false);
        }
    }
}
function handleMaskClick(event: MouseEvent) {
    if (props.closeOnMask && isMaskPressed && event.target === event.currentTarget) {
        requestClose('mask');
    }
    isMaskPressed = false;
}
function handleEscape(event: KeyboardEvent) {
    if (
        event.isComposing ||
        event.defaultPrevented ||
        (event.target as Element).closest('dialog') !== dialogRef.value
    ) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    requestClose('escape');
}
function handleTabNavigation(event: KeyboardEvent) {
    const dialogElement = dialogRef.value;
    if (!dialogElement || event.defaultPrevented || (event.target as Element).closest('dialog') !== dialogElement) {
        return;
    }
    const focusableElements = Array.from(
        dialogElement.querySelectorAll<HTMLElement>(
            'button, input, textarea, select, a[href], [tabindex], [contenteditable]',
        ),
    ).filter(
        (item) =>
            item.tabIndex >= 0 &&
            !item.matches(':disabled') &&
            !item.closest('[inert]') &&
            item.getClientRects().length &&
            item.closest('dialog') === dialogElement,
    );
    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    if (!focusableElements.includes(event.target as HTMLElement) || event.target === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
    }
}
watch(isDialogOpen, syncDialogVisibility, { flush: 'post' });
onMounted(syncDialogVisibility);
onActivated(() => {
    isInactive = false;
    syncDialogVisibility();
});
onDeactivated(handleDeactivate);
onBeforeUnmount(dismissDialog);
</script>

<template>
    <dialog
        ref="dialogRef"
        class="sys-ui-dialog"
        :aria-labelledby="titleId"
        :aria-busy="isClosing"
        aria-modal="true"
        :style="{ width: typeof width === 'number' ? `${width}px` : width }"
        @pointerdown="isMaskPressed = $event.target === $event.currentTarget"
        @click="handleMaskClick"
        @cancel.prevent="requestClose('escape')"
        @keydown.esc="handleEscape"
        @keydown.tab="handleTabNavigation"
    >
        <div v-if="isDialogOpen" class="inner">
            <header>
                <div :id="titleId" class="m-title">
                    <slot name="header">{{ title }}</slot>
                </div>
                <button
                    class="m-icon-button"
                    :aria-label="closeLabel ?? t('ui.closeDialog')"
                    type="button"
                    :disabled="isClosing"
                    @click="requestClose('button')"
                >
                    <sys-ui-icon name="close" />
                </button>
            </header>
            <div class="content"><slot /></div>
            <footer v-if="$slots.footer"><slot name="footer" :close="() => requestClose('button')" /></footer>
        </div>
    </dialog>
</template>

<style scoped lang="scss">
.sys-ui-dialog {
    --dialog-height: calc(100dvh - 32px - env(safe-area-inset-top) - env(safe-area-inset-bottom));

    max-width: calc(100vw - 32px - env(safe-area-inset-left) - env(safe-area-inset-right));
    max-height: var(--dialog-height);
    overflow-wrap: anywhere;
    padding: 0;
    margin: auto;
    border-radius: var(--m-radius);
    border: 1px solid var(--m-line);
    color: var(--m-text);
    background: var(--m-surface);
    box-shadow: var(--m-popup-shadow);
    overscroll-behavior: contain;

    &[open] {
        animation: m-panel-enter var(--m-motion-normal) var(--m-ease-out);
    }

    &::backdrop {
        animation: m-fade-in var(--m-motion-normal) var(--m-ease-standard);
        background: rgb(9 16 31 / 48%);
    }
}

.inner {
    display: flex;
    flex-direction: column;
    max-height: calc(var(--dialog-height) - 4px);

    // 横屏或软键盘压缩视口时，整窗滚动，避免多行页脚挤掉正文。
    @media (height <= 480px) {
        max-height: none;
    }
}

header,
footer {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px var(--m-gap);
}

header {
    justify-content: space-between;
    border-bottom: 1px solid var(--m-line);
}

.content {
    padding: var(--m-gap);
    overflow: auto;
}

footer {
    flex-wrap: wrap;
    justify-content: flex-end;
    border-top: 1px solid var(--m-line);
}
</style>
