<script setup lang="ts" generic="T extends object">
import { computed } from 'vue';
import { useI18n } from '../../i18n';
import SysUiDialog from '../../controls/sys-ui-dialog.vue';
import SysUiButton from '../../controls/sys-ui-button.vue';
import { isDataColumn } from '../core/layout';
import type { GridColumn, GridColumnState } from '../core/types';

const props = defineProps<{
    open: boolean;
    columns: readonly GridColumn<T>[];
    canMove: (index: number, step: number) => boolean;
}>();
const emit = defineEmits<{
    'update:open': [visible: boolean];
    move: [index: number, step: number];
    patch: [id: string, patch: Partial<GridColumnState>];
    reset: [];
}>();
const { t } = useI18n();
const dataColumns = computed(() => props.columns.filter((col) => col.visible && isDataColumn(col)));
// 先还原原生控件，只有收到新的列布局后才显示变更。
function handleVisibility(column: GridColumn<T>, event: Event) {
    const input = event.target as HTMLInputElement;
    input.checked = !!column.visible;
    emit('patch', column.id, { visible: !column.visible });
}
function handlePin(column: GridColumn<T>, event: Event) {
    const select = event.target as HTMLSelectElement;
    const value = select.value;
    select.value = column.fixed ?? '';
    emit('patch', column.id, { fixed: value === 'left' || value === 'right' ? value : null });
}
</script>

<template>
    <sys-ui-dialog :open="open" :title="t('ui.grid.columns')" :width="520" @update:open="emit('update:open', $event)">
        <div v-for="(column, index) in columns" :key="column.id" class="column-line">
            <label
                ><input
                    type="checkbox"
                    :checked="column.visible"
                    :disabled="dataColumns.length === 1 && dataColumns[0].id === column.id"
                    @change="handleVisibility(column, $event)"
                />
                {{ column.title }}</label
            >
            <select
                :aria-label="t('ui.grid.pin', { column: column.title })"
                :value="column.fixed ?? ''"
                @change="handlePin(column, $event)"
            >
                <option value="">{{ t('ui.grid.none') }}</option>
                <option value="left">{{ t('ui.grid.left') }}</option>
                <option value="right">{{ t('ui.grid.right') }}</option>
            </select>
            <sys-ui-button
                size="sm"
                :aria-label="t('ui.grid.moveUp', { column: column.title })"
                :disabled="!canMove(index, -1)"
                @click="emit('move', index, -1)"
                >↑</sys-ui-button
            >
            <sys-ui-button
                size="sm"
                :aria-label="t('ui.grid.moveDown', { column: column.title })"
                :disabled="!canMove(index, 1)"
                @click="emit('move', index, 1)"
                >↓</sys-ui-button
            >
        </div>
        <template #footer="{ close }">
            <sys-ui-button @click="emit('reset')">{{ t('ui.grid.reset') }}</sys-ui-button>
            <sys-ui-button variant="primary" @click="close()">{{ t('ui.confirm') }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>

<style scoped lang="scss">
.column-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 8px 0;
    border-bottom: 1px solid var(--m-line);

    label {
        flex: 1 1 6em;
        overflow-wrap: anywhere;

        @media (width <= 480px) {
            flex-basis: 100%;
        }
    }

    input {
        accent-color: var(--m-primary);
    }

    select {
        min-height: var(--m-control-sm);
        max-width: 100%;
        border: 1px solid var(--m-outline);
        background: var(--m-input);
        color: var(--m-text);
        border-radius: var(--m-radius-sm);
    }
}
</style>
