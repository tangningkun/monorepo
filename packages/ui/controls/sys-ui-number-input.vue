<script setup lang="ts">
import { useI18n } from '../i18n';
import { inject, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { ControlProps, ControlEvents } from '../core/types';
import { parseNumber, stepNumber, type NumberConstraints } from '../core/numbers';
import { controlDraftKey, useControlModel } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
defineOptions({ inheritAttrs: false });
const props = defineProps<ControlProps<number | null> & NumberConstraints & { placeholder?: string }>();
const emit = defineEmits<ControlEvents<number | null> & { invalid: [text: string]; clear: [] }>();
const { value: numberValue, commit } = useControlModel<number | null>(props, null, emit);
const inputRef = ref<HTMLInputElement>();
const inputText = ref('');
const isInvalid = ref(false);
function syncInputText() {
    inputText.value = String(numberValue.value ?? '');
    isInvalid.value = false;
}
watch(numberValue, syncInputText, { immediate: true });
const drafts = inject(controlDraftKey, null);
if (drafts) {
    const draft = {
        error: () => (parseNumber(inputText.value, props) === undefined ? t('ui.form.invalidNumber') : undefined),
        reset: syncInputText,
    };
    drafts.add(draft);
    onBeforeUnmount(() => drafts.delete(draft));
}
watch(
    () => props.disabled || props.readonly,
    (isLocked) => {
        if (isLocked) {
            syncInputText();
        }
    },
);
function applyNumber(next: number | null) {
    commit(next);
    nextTick(syncInputText);
}
function commitInput() {
    if (props.disabled || props.readonly) {
        return;
    }
    const parsedValue = parseNumber(inputText.value, props);
    if (parsedValue === undefined) {
        isInvalid.value = true;
        emit('invalid', inputText.value);
        return;
    }
    applyNumber(parsedValue);
}
function handleKeydown(event: KeyboardEvent) {
    if (props.readonly || event.isComposing) {
        return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const parsedValue = parseNumber(inputText.value, props);
        applyNumber(
            stepNumber(
                parsedValue === undefined ? numberValue.value : parsedValue,
                event.key === 'ArrowUp' ? 1 : -1,
                props,
            ),
        );
    } else if (event.key === 'Enter') {
        commitInput();
        if (isInvalid.value) {
            event.preventDefault();
        }
    } else if (event.key === 'Escape' && (isInvalid.value || inputText.value !== String(numberValue.value ?? ''))) {
        // 仅有草稿时消费 Escape；再次按键仍可关闭父弹窗或退出最大化。
        event.preventDefault();
        event.stopPropagation();
        syncInputText();
    }
}
function handleBlur(event: FocusEvent) {
    commitInput();
    emit('blur', event);
}
function focus() {
    inputRef.value?.focus();
}
function clearInput() {
    applyNumber(null);
    emit('clear');
    focus();
}
defineExpose({ focus });
</script>

<template>
    <div class="sys-ui-field" :data-size="size" :data-disabled="disabled">
        <slot name="prefix" />
        <input
            v-bind="$attrs"
            ref="inputRef"
            v-model="inputText"
            inputmode="decimal"
            role="spinbutton"
            :aria-valuenow="numberValue ?? undefined"
            :aria-valuemin="min"
            :aria-valuemax="max"
            :aria-invalid="
                isInvalid || $attrs['aria-invalid'] === true || $attrs['aria-invalid'] === 'true' || undefined
            "
            :readonly="readonly"
            :disabled="disabled"
            :placeholder="placeholder"
            @input="isInvalid = false"
            @keydown="handleKeydown"
            @blur="handleBlur"
            @focus="emit('focus', $event)"
        />
        <button
            v-if="clearable && inputText && !disabled && !readonly"
            class="sys-ui-clear"
            type="button"
            :aria-label="t('ui.clearNumber')"
            @mousedown.prevent
            @click="clearInput"
        >
            <sys-ui-icon name="close" size="sm" />
        </button>
        <slot name="suffix" />
    </div>
</template>
