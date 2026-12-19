<script setup lang="ts">
import { useI18n } from '../i18n';
import { useId } from 'vue';
import type { ControlSize } from '../core/types';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
defineProps<{
    tone?: 'neutral' | 'primary' | 'success' | 'warning' | 'danger';
    size?: ControlSize;
    closable?: boolean;
}>();
const emit = defineEmits<{ close: [] }>();
const labelId = useId();
</script>

<template>
    <span class="sys-ui-tag" :data-tone="tone" :data-size="size">
        <slot name="icon" />
        <span :id="labelId"><slot /></span>
        <button
            v-if="closable"
            :id="`${labelId}-close`"
            class="sys-ui-clear"
            type="button"
            :aria-label="t('ui.removeTag')"
            :aria-labelledby="`${labelId}-close ${labelId}`"
            @click="emit('close')"
        >
            <sys-ui-icon name="close" size="xs" />
        </button>
    </span>
</template>

<style scoped lang="scss">
.sys-ui-tag {
    --sys-ui-tag-color: var(--m-secondary);

    @each $tone, $token in (primary: primary, success: teal, warning: orange, danger: negative) {
        &[data-tone='#{$tone}'] {
            --sys-ui-tag-color: var(--m-#{$token});
        }
    }

    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: calc(var(--sys-ui-height) - 10px);
    padding-inline: 0.65em;
    border-radius: var(--m-radius-sm);
    font-weight: var(--m-weight-medium);
    color: var(--sys-ui-tag-color);
    background: color-mix(in srgb, var(--sys-ui-tag-color) 10%, var(--m-surface));

    .sys-ui-clear {
        color: inherit;
        margin-right: -4px;
    }
}
</style>
