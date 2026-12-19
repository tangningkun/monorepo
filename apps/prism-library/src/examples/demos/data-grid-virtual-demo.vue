<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiButton, SysUiDataGrid, useI18n, type GridColumn, type RowKey } from '@prism/ui';

interface Device {
    id: number;
    serial: string;
    rack: string;
    temperature: number;
    power: number;
}

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const rows: Device[] = Array.from({ length: 50_000 }, (_, index) => ({
    id: index + 1,
    serial: `SN-${810000 + index}`,
    rack: `R-${Math.floor(index / 40) + 1}`,
    temperature: 24 + ((index * 7) % 31),
    power: 80 + ((index * 13) % 240),
}));
const columns = computed<GridColumn<Device>[]>(() => [
    { id: 'id', field: 'id', title: 'ID', sortable: true },
    { id: 'serial', field: 'serial', title: label('序列号', 'Serial number'), sortable: true },
    { id: 'rack', field: 'rack', title: label('机柜', 'Rack'), sortable: true },
    {
        id: 'temperature',
        field: 'temperature',
        title: label('温度 (°C)', 'Temp. (°C)'),
        sortable: true,
        align: 'right',
    },
    { id: 'power', field: 'power', title: label('功耗 (W)', 'Power (W)'), sortable: true, align: 'right' },
]);
const gridRef = ref<{ scrollToKey(key: RowKey): Promise<boolean> }>();
const target = ref(42001);
const selectedKeys = ref<RowKey[]>([]);
</script>

<template>
    <sys-ui-data-grid
        ref="gridRef"
        v-model:selected-keys="selectedKeys"
        row-key="id"
        :rows="rows"
        :columns="columns"
        :paging="false"
        :virtual="{ height: 320, rowHeight: 40, overscan: 6 }"
        selection="multiple"
    >
        <template #toolbar>
            <form @submit.prevent="gridRef?.scrollToKey(target)">
                <label>
                    {{ label('设备 ID', 'Device ID') }}
                    <input v-model.number="target" type="number" min="1" :max="rows.length" required />
                </label>
                <sys-ui-button size="sm" native-type="submit">{{ label('定位', 'Jump to device') }}</sys-ui-button>
            </form>
            <output>{{ label('已选设备：', 'Selected devices:') }} {{ selectedKeys.length }}</output>
        </template>
    </sys-ui-data-grid>
</template>

<style scoped lang="scss">
form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

input {
    width: 7em;
    margin-inline-start: 4px;
    padding: 4px 8px;
    color: var(--m-text);
    background: var(--m-input);
    border: 1px solid var(--m-outline);
    border-radius: var(--m-radius-md);
}
</style>
