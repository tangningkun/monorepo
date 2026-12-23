<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Form as AForm, Input as AInput } from 'ant-design-vue';
import { PrismDataGrid, useI18n, type GridColumn, type RowKey } from '@prism/ui';

interface Device {
    id: number;
    serial: string;
    rack: string;
    temperature: number;
    power: number;
}

const { locale } = useI18n();
/** 按当前语言选择设备表和定位工具的中文或英文文案。 */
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
const target = ref('42001');
const selectedKeys = ref<RowKey[]>([]);
</script>

<template>
    <prism-data-grid
        ref="gridRef"
        v-model:selected-keys="selectedKeys"
        row-key="id"
        :rows="rows"
        :columns="columns"
        :paging="false"
        :virtual="{ height: 600, rowHeight: 40, overscan: 5 }"
        selection="multiple"
    >
        <template #toolbar>
            <a-form class="flex flex-wrap items-center gap-2" @submit="gridRef?.scrollToKey(Number(target))">
                <label class="flex items-center gap-1">
                    {{ label('设备 ID', 'Device ID') }}
                    <a-input
                        v-model:value="target"
                        class="w-[7em]!"
                        type="number"
                        :min="1"
                        :max="rows.length"
                        required
                    />
                </label>
                <a-button size="small" html-type="submit">{{ label('定位', 'Jump to device') }}</a-button>
            </a-form>
            <output>{{ label('已选设备：', 'Selected devices:') }} {{ selectedKeys.length }}</output>
        </template>
    </prism-data-grid>
</template>
