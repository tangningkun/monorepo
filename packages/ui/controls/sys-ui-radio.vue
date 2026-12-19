<script setup lang="ts">
import { inject } from 'vue';
import { radioContext } from '../foundation/radio';
import type { OptionKey } from '../core/types';
defineProps<{ value: OptionKey; disabled?: boolean }>();
const group = inject(radioContext);
if (!group) {
    throw new Error('SysUiRadio requires SysUiRadioGroup');
}
</script>

<template>
    <label class="sys-ui-radio">
        <input
            type="radio"
            :name="group.name"
            :value="value"
            :checked="group.value() === value"
            :data-selected="group.value() === value"
            :disabled="disabled || group.disabled()"
            @click="group.readonly() && $event.preventDefault()"
            @change="group.select(value)"
        />
        <slot>{{ value }}</slot>
    </label>
</template>

<style scoped lang="scss">
.sys-ui-radio {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    cursor: pointer;

    &:has(:disabled) {
        cursor: not-allowed;
        opacity: 0.55;
    }

    input {
        width: 1.12em;
        height: 1.12em;
        margin: 0;
        accent-color: var(--m-solid);
        cursor: inherit;
    }
}
</style>
