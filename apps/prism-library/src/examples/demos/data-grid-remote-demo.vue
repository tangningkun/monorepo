<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    SysUiDataGrid,
    SysUiSwitch,
    runGridQuery,
    useI18n,
    type GridColumn,
    type GridLoad,
    type SummarySpec,
} from '@prism/ui';

interface Shipment {
    id: string;
    route: string;
    departure: string;
    parcels: number;
    weight: number;
}

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const routes = ['PVG → SIN', 'CAN → HKG', 'PEK → NRT', 'SZX → SIN'];
const shipments: Shipment[] = Array.from({ length: 37 }, (_, index) => ({
    id: `AWB-${83420 + index}`,
    route: routes[index % routes.length],
    departure: `2026-12-${10 + Math.floor(index / 3)}`,
    parcels: 4 + ((index * 5) % 17),
    weight: 32 + ((index * 43) % 170),
}));
const columns = computed<GridColumn<Shipment>[]>(() => [
    { id: 'id', field: 'id', title: label('运单号', 'Waybill'), sortable: true, searchable: true },
    { id: 'route', field: 'route', title: label('航线', 'Route'), sortable: true, searchable: true, filterable: true },
    { id: 'departure', field: 'departure', title: label('发运日期', 'Departure'), sortable: true },
    { id: 'parcels', field: 'parcels', title: label('包裹数', 'Parcels'), sortable: true, align: 'right' },
    { id: 'weight', field: 'weight', title: label('重量 (kg)', 'Weight (kg)'), sortable: true, align: 'right' },
]);
const summaries: SummarySpec[] = [
    { id: 'pageParcels', column: 'parcels', op: 'sum', scope: 'page' },
    { id: 'filteredWeight', column: 'weight', op: 'sum', scope: 'filtered' },
];
const failNext = ref(false);

function delay(signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
        signal.throwIfAborted();
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', cancel);
            resolve();
        }, 600);
        function cancel() {
            clearTimeout(timer);
            reject(signal.reason);
        }
        signal.addEventListener('abort', cancel, { once: true });
    });
}

const load: GridLoad<Shipment> = async (request, signal) => {
    const shouldFail = failNext.value;
    await delay(signal);
    if (shouldFail) {
        failNext.value = false;
        throw new Error(label('模拟请求失败，请重试。', 'Simulated request failure. Please retry.'));
    }
    const { rows, total, summaries, page } = runGridQuery(shipments, columns.value, request);
    // 远程接口对越界请求返回空页，交给表格按最新总数补查一次。
    return { rows: page === request.query.page ? rows : [], total, summaries };
};
</script>

<template>
    <sys-ui-data-grid
        row-key="id"
        :load="load"
        :columns="columns"
        :summaries="summaries"
        :default-query="{ pageSize: 5 }"
        :page-sizes="[5, 10, 20]"
    >
        <template #toolbar>
            <sys-ui-switch v-model="failNext" size="sm">{{ label('下次请求失败', 'Fail next request') }}</sys-ui-switch>
        </template>
    </sys-ui-data-grid>
</template>
