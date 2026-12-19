<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiDataGrid, useI18n, type GridColumn, type GridEditing } from '@prism/ui';

interface StockItem {
    id: number;
    sku: string;
    quantity: number;
    active: boolean;
}

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const rows = ref<StockItem[]>([
    { id: 101, sku: 'KB-012', quantity: 36, active: true },
    { id: 102, sku: 'MS-205', quantity: 18, active: true },
    { id: 103, sku: 'HD-430', quantity: 0, active: false },
]);
let nextId = 104;
const mode = ref<GridEditing<StockItem>['mode']>('batch');
const editing = computed<GridEditing<StockItem>>(() => ({
    mode: mode.value,
    allowAdd: true,
    allowUpdate: true,
    allowDelete: true,
    createRow: () => ({ id: nextId++, sku: '', quantity: 1, active: true }),
}));
const columns = computed<GridColumn<StockItem>[]>(() => [
    { id: 'id', field: 'id', title: 'ID', width: 80, editable: false },
    {
        id: 'sku',
        field: 'sku',
        title: label('货号', 'SKU'),
        editor: 'text',
        editable: true,
        required: true,
        validate: (value) =>
            typeof value === 'string' && /^[A-Z]{2}-\d{3}$/.test(value)
                ? undefined
                : label('请按 KB-012 的格式输入货号', 'Use the format KB-012'),
    },
    {
        id: 'quantity',
        field: 'quantity',
        title: label('库存', 'Quantity'),
        editor: 'number',
        editable: true,
        required: true,
        validate: (value) =>
            typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
                ? undefined
                : label('库存必须为非负整数', 'Enter a whole number of zero or more'),
    },
    {
        id: 'active',
        field: 'active',
        title: label('在售', 'On sale'),
        editor: 'checkbox',
        editable: true,
        format: (value) => (value ? label('是', 'Yes') : label('否', 'No')),
    },
]);
const committed = computed(() =>
    rows.value
        .map(({ sku, quantity, active }) => `${sku} × ${quantity}${active ? '' : label('（已下架）', ' (off sale)')}`)
        .join(' · '),
);
</script>

<template>
    <div class="inventory-editor">
        <label>
            {{ label('编辑模式', 'Edit mode') }}
            <select v-model="mode">
                <option value="batch">{{ label('批量', 'Batch') }}</option>
                <option value="row">{{ label('行内', 'Row') }}</option>
                <option value="popup">{{ label('弹窗', 'Popup') }}</option>
                <option value="cell">{{ label('单元格', 'Cell') }}</option>
            </select>
        </label>
        <sys-ui-data-grid
            :key="mode"
            v-model:rows="rows"
            row-key="id"
            :columns="columns"
            :editing="editing"
            :paging="false"
            :column-chooser="false"
        />
        <output>{{ label('已保存库存：', 'Saved inventory:') }} {{ committed || '—' }}</output>
    </div>
</template>

<style scoped lang="scss">
.inventory-editor {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    width: 100%;
}

select {
    margin-inline-start: 6px;
    padding: 4px 8px;
    color: var(--m-text);
    background: var(--m-input);
    border: 1px solid var(--m-outline);
    border-radius: var(--m-radius-md);
}

output {
    color: var(--m-secondary);
    overflow-wrap: anywhere;
}
</style>
