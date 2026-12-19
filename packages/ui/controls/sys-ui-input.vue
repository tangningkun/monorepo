<script setup lang="ts">
import { useI18n } from '../i18n';
import { nextTick, ref } from 'vue';
import type { ControlEvents, ControlProps } from '../core/types';
import { useControlModel } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
defineOptions({ inheritAttrs: false });
const props = withDefaults(
    defineProps<
        ControlProps<string> & {
            type?: 'text' | 'password' | 'search';
            placeholder?: string;
            maxLength?: number;
        }
    >(),
    { type: 'text' },
);
const emit = defineEmits<ControlEvents<string> & { input: [text: string]; enter: [event: KeyboardEvent]; clear: [] }>();
const { value: inputValue, commit } = useControlModel(props, '', emit);
const inputRef = ref<HTMLInputElement>();
let isComposing = false;
let pendingText: string | undefined;

function updateInputValue(text: string) {
    if (pendingText === text) {
        return;
    }
    pendingText = text;
    if (commit(text)) {
        emit('input', text);
    }
    nextTick(() => {
        pendingText = undefined;
        if (inputRef.value && !isComposing && inputRef.value.value !== inputValue.value) {
            inputRef.value.value = inputValue.value;
        }
    });
}

function handleInput(event: Event) {
    if (!isComposing && !(event as InputEvent).isComposing) {
        updateInputValue((event.target as HTMLInputElement).value);
    }
}
function handleCompositionEnd() {
    if (isComposing) {
        isComposing = false;
        updateInputValue(inputRef.value!.value);
    }
}
function handleBlur(event: FocusEvent) {
    // 失焦时输入法可能尚未结束组词，先提交文本再通知表单校验。
    handleCompositionEnd();
    emit('blur', event);
}
function handleEnter(event: KeyboardEvent) {
    if (!isComposing && !event.isComposing) {
        emit('enter', event);
    }
}
function focus() {
    inputRef.value?.focus();
}
function clearInput() {
    updateInputValue('');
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
            :value="inputValue"
            :type="type"
            :maxlength="maxLength"
            :placeholder="placeholder"
            :disabled="disabled"
            :readonly="readonly"
            @compositionstart="isComposing = true"
            @compositionend="handleCompositionEnd"
            @input="handleInput"
            @keydown.enter="handleEnter"
            @focus="emit('focus', $event)"
            @blur="handleBlur"
        />
        <button
            v-if="clearable && inputValue && !disabled && !readonly"
            type="button"
            class="sys-ui-clear"
            :aria-label="t('ui.clearInput')"
            @mousedown.prevent
            @click="clearInput"
        >
            <sys-ui-icon name="close" size="sm" />
        </button>
        <slot name="suffix" />
    </div>
</template>

<style scoped lang="scss">
input[type='search']::-webkit-search-cancel-button {
    appearance: none;
}
</style>
