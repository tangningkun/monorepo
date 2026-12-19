<script setup lang="ts">
import { useI18n } from '../i18n';
import { onActivated, onDeactivated, ref, watchEffect } from 'vue';

const { t } = useI18n();
const props = withDefaults(defineProps<{ active?: boolean; delay?: number; text?: string; blocking?: boolean }>(), {
    active: true,
    delay: 0,
});
const isVisible = ref(false);
const isInactive = ref(false);
onDeactivated(() => {
    isInactive.value = true;
});
onActivated(() => {
    isInactive.value = false;
});
watchEffect((cleanup) => {
    isVisible.value = false;
    if (!props.active || isInactive.value) {
        return;
    }
    if (props.delay <= 0) {
        isVisible.value = true;
        return;
    }
    const delayTimer = setTimeout(() => {
        isVisible.value = true;
    }, props.delay);
    cleanup(() => clearTimeout(delayTimer));
});
</script>

<template>
    <div class="sys-ui-loading" :aria-busy="active">
        <div v-if="$slots.default" :inert="active && blocking"><slot /></div>
        <div v-if="isVisible" class="indicator" :class="{ overlay: !!$slots.default, blocking }" role="status">
            <slot name="indicator"><span class="sys-ui-spinner" aria-hidden="true" /></slot>
            {{ text ?? t('ui.loading') }}
        </div>
    </div>
</template>

<style scoped lang="scss">
.sys-ui-loading {
    position: relative;
    min-width: 0;
}

.indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--m-primary);
    pointer-events: none;

    &.overlay {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background: color-mix(in srgb, var(--m-surface) 85%, transparent);
    }

    &.blocking {
        pointer-events: auto;
        cursor: wait;
    }
}
</style>
