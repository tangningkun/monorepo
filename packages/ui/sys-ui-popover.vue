<script setup lang="ts">
import { useFloatingPanel } from './foundation/panel';

defineProps<{ label: string }>();
const {
    open: isPanelOpen,
    anchor: anchorRef,
    panel: panelRef,
    toggle: togglePanel,
    close: closePanel,
} = useFloatingPanel(() => false, undefined, 'end');
</script>

<template>
    <div ref="anchorRef" class="m-popover">
        <button
            type="button"
            class="m-icon-button"
            :aria-label="label"
            :title="label"
            :aria-expanded="isPanelOpen"
            @click="togglePanel"
        >
            <slot name="trigger" />
        </button>
        <div v-if="isPanelOpen" ref="panelRef" class="m-popover-panel">
            <slot :close="() => closePanel(true)" />
        </div>
    </div>
</template>
