<script setup lang="ts">
import type { ControlSize } from '../core/types';

withDefaults(
    defineProps<{
        variant?: 'primary' | 'default' | 'danger' | 'text';
        nativeType?: 'button' | 'submit' | 'reset';
        loading?: boolean;
        disabled?: boolean;
        size?: ControlSize;
    }>(),
    { variant: 'default', nativeType: 'button' },
);
const emit = defineEmits<{ click: [event: MouseEvent] }>();
</script>

<template>
    <button
        class="sys-ui-button"
        :type="nativeType"
        :data-size="size"
        :data-variant="variant"
        :aria-busy="loading"
        :disabled="disabled || loading"
        @click="emit('click', $event)"
    >
        <span v-if="loading" class="sys-ui-spinner" aria-hidden="true" />
        <slot v-else name="icon" />
        <slot />
    </button>
</template>

<style scoped lang="scss">
.sys-ui-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: var(--sys-ui-height);
    padding: 4px 1em;
    font-weight: var(--m-weight-medium);
    background: var(--m-surface);
    border: 1px solid var(--m-outline);
    border-radius: var(--m-radius-md);
    color: var(--m-text);
    vertical-align: middle;

    &:hover:not(:disabled) {
        color: var(--m-primary);
        border-color: var(--m-primary);
        background: var(--m-soft);
    }

    &[data-variant='text'] {
        background: transparent;
        color: var(--m-primary);
        border-color: transparent;
    }

    &[data-variant='primary'],
    &[data-variant='danger'] {
        --sys-ui-button-fill: var(--m-solid);

        background: var(--sys-ui-button-fill);
        color: white;
        border-color: transparent;

        &:hover:not(:disabled) {
            background: color-mix(in srgb, var(--sys-ui-button-fill) 82%, black);
            border-color: transparent;
            color: white;
        }
    }

    &[data-variant='danger'] {
        --sys-ui-button-fill: color-mix(in srgb, var(--m-negative) 73%, #79072b);
    }
}
</style>
