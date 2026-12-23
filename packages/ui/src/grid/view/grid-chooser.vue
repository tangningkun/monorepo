<script setup lang="ts" generic="T extends object">
import { Button as AButton, Checkbox as ACheckbox, Modal as AModal, Select as ASelect } from 'ant-design-vue';
import { computed } from 'vue';
import { useI18n } from '../../locales';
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
const pinOptions = computed(() => [
    { value: '', label: t('ui.grid.none') },
    { value: 'left', label: t('ui.grid.left') },
    { value: 'right', label: t('ui.grid.right') },
]);
/** 把选择器的空选项转换成列布局协议中的 null，取消固定。 */
function handlePin(column: GridColumn<T>, value: unknown) {
    emit('patch', column.id, { fixed: value === 'left' || value === 'right' ? value : null });
}
</script>

<template>
    <a-modal :open="open" :title="t('ui.grid.columns')" :width="520" @cancel="emit('update:open', false)">
        <div
            v-for="(column, index) in columns"
            :key="column.id"
            class="flex flex-wrap items-center gap-1.5 border-b border-(--m-line) py-2"
        >
            <a-checkbox
                class="flex-[1_1_6em] wrap-anywhere max-[480px]:basis-full"
                :checked="!!column.visible"
                :disabled="dataColumns.length === 1 && dataColumns[0].id === column.id"
                @update:checked="emit('patch', column.id, { visible: $event })"
                >{{ column.title }}</a-checkbox
            >
            <a-select
                size="small"
                class="min-w-24 max-w-full"
                :aria-label="t('ui.grid.pin', { column: column.title })"
                :value="column.fixed ?? ''"
                :options="pinOptions"
                :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
                @update:value="handlePin(column, $event)"
            />
            <a-button
                size="small"
                :aria-label="t('ui.grid.moveUp', { column: column.title })"
                :disabled="!canMove(index, -1)"
                @click="emit('move', index, -1)"
                >↑</a-button
            >
            <a-button
                size="small"
                :aria-label="t('ui.grid.moveDown', { column: column.title })"
                :disabled="!canMove(index, 1)"
                @click="emit('move', index, 1)"
                >↓</a-button
            >
        </div>
        <template #footer>
            <a-button @click="emit('reset')">{{ t('ui.grid.reset') }}</a-button>
            <a-button type="primary" @click="emit('update:open', false)">{{ t('ui.confirm') }}</a-button>
        </template>
    </a-modal>
</template>
