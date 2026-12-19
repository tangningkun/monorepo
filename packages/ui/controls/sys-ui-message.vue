<script setup lang="ts">
import { onBeforeUnmount, onDeactivated, watch, onMounted, onActivated } from 'vue';
import { useI18n } from '../i18n';
import { useBoundValue } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';
const props = withDefaults(
    defineProps<{
        open?: boolean;
        defaultOpen?: boolean;
        duration?: number;
        tone?: 'success' | 'error' | 'info';
        closable?: boolean;
    }>(),
    { defaultOpen: undefined, duration: 3000, tone: 'info', closable: true },
);
const emit = defineEmits<{ 'update:open': [open: boolean]; close: [reason: 'button' | 'timeout' | 'deactivate'] }>();
const { t } = useI18n();
const { value: visible, set } = useBoundValue('open', () => props.open, props.defaultOpen, true);
let timer: ReturnType<typeof setTimeout> | undefined;
let active = false;
function stop() {
    clearTimeout(timer);
}
function close(reason: 'button' | 'timeout' | 'deactivate') {
    stop();
    if (set(false)) {
        emit('update:open', false);
        emit('close', reason);
    }
}
function start() {
    stop();
    if (visible.value && active && props.duration > 0) {
        timer = setTimeout(() => close('timeout'), props.duration);
    }
}
function activate() {
    active = true;
    start();
}
watch([visible, () => props.duration, () => props.tone], start);
onMounted(activate);
onActivated(activate);
onDeactivated(() => {
    active = false;
    close('deactivate');
});
onBeforeUnmount(stop);
</script>

<template>
    <div
        v-if="visible"
        class="sys-ui-message"
        :data-tone="tone"
        :role="tone === 'error' ? 'alert' : 'status'"
        aria-atomic="true"
        @mouseenter="stop"
        @mouseleave="start"
        @focusin="stop"
        @focusout="start"
    >
        <sys-ui-icon :name="tone === 'success' ? 'check' : tone" />
        <div><slot /></div>
        <button
            v-if="closable"
            type="button"
            class="m-icon-button"
            :aria-label="t('ui.closeMessage')"
            @click="close('button')"
        >
            <sys-ui-icon name="close" size="sm" />
        </button>
    </div>
</template>

<style scoped lang="scss">
.sys-ui-message {
    --tone: var(--m-primary);

    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    color: var(--tone);
    border-radius: var(--m-radius-md);
    background: color-mix(in srgb, var(--tone) 9%, var(--m-surface));
    border: 1px solid color-mix(in srgb, var(--tone) 22%, transparent);

    &[data-tone='success'] {
        --tone: var(--m-teal);
    }

    &[data-tone='error'] {
        --tone: var(--m-negative);
    }

    div {
        flex: 1;
        min-width: 0;
        color: var(--m-text);
        overflow-wrap: anywhere;
    }

    button {
        width: 24px;
        height: 24px;
    }
}
</style>
