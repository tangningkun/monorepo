<script setup lang="ts">
import { useI18n } from '../i18n';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
defineProps<{ compact?: boolean; description?: string }>();
</script>

<template>
    <div class="sys-ui-empty" :class="{ compact }">
        <slot name="image"><sys-ui-icon name="mdi:layers-triple-outline" :size="compact ? 'xl' : 'xxl'" /></slot>
        <div role="status">
            <slot>{{ description ?? t('ui.empty') }}</slot>
        </div>
        <slot name="actions" />
    </div>
</template>

<style scoped lang="scss">
.sys-ui-empty {
    display: grid;
    gap: 12px;
    justify-items: center;
    text-align: center;
    padding: 36px 12px;
    color: var(--m-muted);

    &.compact {
        gap: 6px;
        padding: 12px;
    }
}
</style>
