<script setup lang="ts">
import { Checkbox as ACheckbox, Input as AInput, InputNumber as AInputNumber } from 'ant-design-vue';
import { computed, nextTick, onMounted, ref } from 'vue';
import type { ColumnBase } from '../core/types';

defineOptions({ inheritAttrs: false });
const props = defineProps<{ column: ColumnBase; value: unknown; disabled: boolean; error?: string; focus?: boolean }>();
const emit = defineEmits<{ change: [value: unknown]; save: []; cancel: [] }>();
const inputRef = ref<{ focus: () => void }>();
const inputAttrs = computed(() => ({
    disabled: props.disabled,
    'aria-label': props.column.title,
    'aria-required': !!props.column.required,
    'aria-invalid': !!props.error,
    title: props.error,
}));
onMounted(() => {
    if (props.focus) {
        nextTick(() => inputRef.value?.focus());
    }
});
/** 输入法组词期间不处理按键，其余时间拦截 Enter 请求保存、Escape 请求取消，避免冒泡。 */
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
    <span class="block min-w-0 max-w-full" @keydown="handleKeydown">
        <a-checkbox
            v-if="column.editor === 'checkbox'"
            ref="inputRef"
            v-bind="inputAttrs"
            :checked="value === true"
            :class="{ 'outline-1 outline-(--m-negative)': error }"
            @update:checked="emit('change', $event)"
        />
        <a-input-number
            v-else-if="column.editor === 'number'"
            ref="inputRef"
            v-bind="inputAttrs"
            size="small"
            class="w-full! min-w-0"
            :status="error ? 'error' : undefined"
            :value="typeof value === 'number' || typeof value === 'string' ? value : ''"
            @update:value="emit('change', $event)"
        />
        <a-input
            v-else
            ref="inputRef"
            v-bind="inputAttrs"
            size="small"
            :status="error ? 'error' : undefined"
            :value="String(value ?? '')"
            @update:value="emit('change', $event)"
        />
    </span>
</template>
