<script setup lang="ts">
import SysUiDialog from './sys-ui-dialog.vue';
import type { DialogCloseReason } from '../core/types';
defineOptions({ inheritAttrs: false });
const props = withDefaults(
    defineProps<{
        title: string;
        placement?: 'left' | 'right';
        width?: number | string;
        open?: boolean;
        defaultOpen?: boolean;
        beforeClose?: (reason: DialogCloseReason) => boolean | Promise<boolean>;
        closeLabel?: string;
        closeOnMask?: boolean;
    }>(),
    { placement: 'right', width: 420, open: undefined, defaultOpen: undefined, closeOnMask: true },
);
const emit = defineEmits<{
    'update:open': [open: boolean];
    open: [];
    close: [reason: DialogCloseReason];
    closed: [];
    'close-error': [error: unknown];
}>();
</script>

<template>
    <sys-ui-dialog
        class="sys-ui-drawer"
        :data-placement="placement"
        :title="title"
        :width="width"
        v-bind="props.open === undefined ? $attrs : { ...$attrs, open: props.open }"
        :default-open="defaultOpen"
        :before-close="beforeClose"
        :close-label="closeLabel"
        :close-on-mask="closeOnMask"
        @update:open="emit('update:open', $event)"
        @open="emit('open')"
        @close="emit('close', $event)"
        @closed="emit('closed')"
        @close-error="emit('close-error', $event)"
    >
        <template v-if="$slots.header" #header><slot name="header" /></template>
        <slot />
        <template v-if="$slots.footer" #footer="scope"><slot name="footer" v-bind="scope" /></template>
    </sys-ui-dialog>
</template>

<style scoped lang="scss">
.sys-ui-dialog.sys-ui-drawer {
    --dialog-height: 100dvh;
    --drawer-from: 100%;

    height: var(--dialog-height);
    max-width: 100vw;
    margin: 0 0 0 auto;
    border: 0;
    border-radius: 0;
    padding-block: env(safe-area-inset-top) env(safe-area-inset-bottom);

    @media (prefers-reduced-motion: no-preference) {
        &[open] {
            animation: drawer-enter var(--m-motion-normal) var(--m-ease-out);
        }
    }

    &[data-placement='left'] {
        --drawer-from: -100%;

        margin: 0 auto 0 0;
    }

    &:deep(.inner) {
        height: 100%;
        max-height: 100%;
    }

    &:deep(.content) {
        flex: 1;
    }
}

@keyframes drawer-enter {
    from {
        transform: translateX(var(--drawer-from));
    }

    to {
        transform: translateX(0);
    }
}
</style>
