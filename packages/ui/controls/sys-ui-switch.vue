<script setup lang="ts">
import { ref } from 'vue';
import type { ControlProps, ControlEvents } from '../core/types';
import { useControlModel } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const props = withDefaults(defineProps<ControlProps<boolean> & { loading?: boolean }>(), { defaultValue: undefined });
const emit = defineEmits<ControlEvents<boolean>>();
const { value: isChecked, commit } = useControlModel(props, false, emit);
const buttonRef = ref<HTMLButtonElement>();
defineExpose({ focus: () => buttonRef.value?.focus() });
</script>

<template>
    <button
        ref="buttonRef"
        class="sys-ui-switch"
        type="button"
        role="switch"
        :data-size="size"
        :disabled="disabled || loading"
        :aria-busy="loading"
        :aria-checked="isChecked"
        :aria-readonly="readonly"
        @click="commit(!isChecked)"
        @focus="emit('focus', $event)"
        @blur="emit('blur', $event)"
    >
        <span class="track" aria-hidden="true">
            <span class="thumb"><span v-if="loading" class="sys-ui-spinner" /></span>
            <slot v-if="isChecked" name="checked"><sys-ui-icon name="check" size="xxs" /></slot>
            <slot v-else name="unchecked"><sys-ui-icon name="close" size="xxs" /></slot>
        </span>
        <slot />
    </button>
</template>

<style scoped lang="scss">
.sys-ui-switch,
.track,
.thumb {
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.sys-ui-switch {
    min-height: var(--sys-ui-height);
    gap: 8px;
    vertical-align: middle;
    border-radius: var(--m-radius-sm);

    &[aria-checked='true'] .track {
        background: var(--m-solid);
        padding-inline: 5px calc(1.3em + 9px);

        .thumb {
            left: calc(100% - 1.3em - 5px);
        }
    }
}

.track {
    position: relative;
    flex: none;
    min-width: 3em;
    min-height: calc(1.3em + 6px);
    padding: 3px 5px 3px calc(1.3em + 9px);
    transition: background-color var(--m-motion-normal) var(--m-ease-standard);
    border-radius: 10em;
    background: var(--m-muted);
    color: white;
    font-size: 0.9em;
    line-height: 1;
}

.thumb {
    position: absolute;
    left: 5px;
    transition: left var(--m-motion-normal) var(--m-ease-out);
    width: 1.3em;
    height: 1.3em;
    background: white;
    color: var(--m-solid);
    border-radius: 50%;
}
</style>
