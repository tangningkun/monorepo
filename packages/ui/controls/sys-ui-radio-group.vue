<script setup lang="ts">
import { provide, ref, useId, nextTick } from 'vue';
import { radioContext } from '../foundation/radio';
import { useControlModel } from '../foundation/model';
import type { ControlEvents, ControlProps, OptionKey } from '../core/types';
const props = defineProps<Omit<ControlProps<OptionKey | null>, 'clearable'> & { vertical?: boolean }>();
const emit = defineEmits<ControlEvents<OptionKey | null>>();
const { value, commit } = useControlModel<OptionKey | null>(props, null, emit);
const root = ref<HTMLElement>();
function select(key: OptionKey) {
    const original = value.value;
    const radios = Array.from(root.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? []);
    const previous = radios.find((input) => input.dataset.selected === 'true');
    commit(key);
    nextTick(() => {
        if (value.value !== original) {
            return;
        }
        for (const radio of radios) {
            radio.checked = radio === previous;
        }
    });
}
provide(radioContext, {
    name: useId(),
    value: () => value.value,
    disabled: () => !!props.disabled,
    readonly: () => !!props.readonly,
    select,
});
function focus() {
    const query = (selector: string) => root.value?.querySelector<HTMLInputElement>(selector);
    (query('input:checked:enabled') ?? query('input:enabled'))?.focus();
}
function leave(event: FocusEvent) {
    if (!root.value?.contains(event.relatedTarget as Node | null)) {
        emit('blur', event);
    }
}
defineExpose({ focus });
</script>

<template>
    <div
        ref="root"
        class="sys-ui-radio-group"
        role="radiogroup"
        tabindex="-1"
        :data-size="size"
        :data-vertical="vertical"
        :aria-readonly="readonly"
        :aria-disabled="disabled"
        @focus.self="focus"
        @focusin="emit('focus', $event)"
        @focusout="leave"
        @keydown="readonly && $event.key.startsWith('Arrow') && $event.preventDefault()"
    >
        <slot />
    </div>
</template>

<style scoped lang="scss">
.sys-ui-radio-group {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 18px;
    min-height: var(--m-control-md);

    &[data-vertical='true'] {
        flex-direction: column;
        align-items: flex-start;
    }

    &[data-size='sm'] {
        font-size: var(--m-font-sm);
        min-height: var(--m-control-sm);
    }

    &[data-size='lg'] {
        font-size: var(--m-font-lg);
        min-height: var(--m-control-lg);
    }
}
</style>
