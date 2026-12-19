<script setup lang="ts">
import { nextTick, ref } from 'vue';
import type { ControlProps, ControlEvents } from '../core/types';
import { useControlModel } from '../foundation/model';

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ControlProps<boolean> & { indeterminate?: boolean }>(), {
    defaultValue: undefined,
});
const emit = defineEmits<ControlEvents<boolean>>();
const { value: isChecked, commit } = useControlModel(props, false, emit);
const inputRef = ref<HTMLInputElement>();
function handleChange() {
    commit(inputRef.value!.checked);
    nextTick(() => {
        if (inputRef.value) {
            inputRef.value.checked = isChecked.value;
            inputRef.value.indeterminate = !!props.indeterminate;
        }
    });
}
defineExpose({ focus: () => inputRef.value?.focus() });
</script>

<template>
    <label class="sys-ui-checkbox" :data-size="size" :data-disabled="disabled">
        <input
            v-bind="$attrs"
            ref="inputRef"
            type="checkbox"
            :checked="isChecked"
            :indeterminate="indeterminate"
            :disabled="disabled"
            :aria-readonly="readonly"
            :aria-checked="indeterminate ? 'mixed' : isChecked"
            @click="readonly && $event.preventDefault()"
            @change="handleChange"
            @focus="emit('focus', $event)"
            @blur="emit('blur', $event)"
        />
        <slot />
    </label>
</template>

<style scoped lang="scss">
.sys-ui-checkbox {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: var(--sys-ui-height);
    cursor: pointer;

    &[data-disabled='true'] {
        cursor: not-allowed;
        opacity: 0.55;
    }

    input {
        width: 1.18em;
        height: 1.18em;
        flex: none;
        margin: 0;
        cursor: inherit;
    }
}
</style>
