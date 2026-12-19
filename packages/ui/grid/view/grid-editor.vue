<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import type { ColumnBase } from '../core/types';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ column: ColumnBase; value: unknown; disabled: boolean; error?: string; focus?: boolean }>();
const emit = defineEmits<{ change: [value: unknown]; save: []; cancel: [] }>();
const inputRef = ref<HTMLInputElement>();
onMounted(() => {
    if (props.focus) {
        nextTick(() => inputRef.value?.focus());
    }
});
function handleInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.type === 'checkbox') {
        emit('change', input.checked);
    } else if (input.type === 'number') {
        emit('change', input.value === '' ? null : input.valueAsNumber);
    } else {
        emit('change', input.value);
    }
}
function handleKeydown(event: KeyboardEvent) {
    if (event.isComposing) {
        return;
    }
    if (event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape') {
            emit('cancel');
        } else {
            emit('save');
        }
    }
}
</script>

<template>
    <input
        ref="inputRef"
        class="grid-input"
        :type="column.editor ?? 'text'"
        :checked="value === true"
        :value="value ?? ''"
        :disabled="disabled"
        :aria-label="column.title"
        :aria-required="!!column.required"
        :aria-invalid="!!error"
        :title="error"
        @input="handleInput"
        @keydown="handleKeydown"
    />
</template>

<style scoped lang="scss">
.grid-input {
    max-width: 100%;
    accent-color: var(--m-primary);

    &:not([type='checkbox']) {
        width: 100%;
        min-width: 0;
        padding: 3px 8px;
        height: var(--m-control-sm);
        color: var(--m-text);
        background: var(--m-input);
        border: 1px solid var(--m-outline);
        border-radius: var(--m-radius-sm);
    }

    &[aria-invalid='true'] {
        border-color: var(--m-negative);
    }
}
</style>
