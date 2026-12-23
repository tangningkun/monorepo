<script setup lang="ts">
import { computed, ref } from 'vue';
import { Tag as ATag } from 'ant-design-vue';
import { PrismDataGrid, createQuery, useI18n, type GridColumn, type RowKey, type SummarySpec } from '@prism/ui';

interface Order {
    id: string;
    date: string;
    customer: string;
    product: string;
    units: number;
    amount: number;
    status: string;
    color: 'warning' | 'blue' | 'success';
}

const { locale } = useI18n();
/** 按当前语言选择订单表的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const rows = computed<Order[]>(() => {
    const customers = [
        label('松林设计', 'Pine Design'),
        label('远航物流', 'Voyage Logistics'),
        label('北辰科技', 'Polaris Tech'),
        label('澄海咨询', 'Clearwater Consulting'),
        label('云杉教育', 'Spruce Education'),
    ];
    const products = [
        { name: label('升降桌', 'Standing desk'), price: 1580 },
        { name: label('办公椅', 'Office chair'), price: 760 },
        { name: label('显示器支架', 'Monitor arm'), price: 285 },
        { name: label('阅读灯', 'Desk lamp'), price: 198 },
    ];
    const stages = [
        { status: label('待发货', 'Processing'), color: 'warning' },
        { status: label('运输中', 'In transit'), color: 'blue' },
        { status: label('已签收', 'Delivered'), color: 'success' },
    ] as const;
    return Array.from({ length: 25 }, (_, index) => {
        const product = products[index % products.length];
        const units = 3 + ((index * 7) % 24);
        return {
            id: `SO-${260875 - index}`,
            date: `2026-11-${28 - Math.floor(index / 3)}`,
            customer: customers[index % customers.length],
            product: product.name,
            units,
            amount: units * product.price,
            ...stages[index % stages.length],
        };
    });
});

const columns = computed<GridColumn<Order>[]>(() => {
    const currency = new Intl.NumberFormat(locale.value, {
        style: 'currency',
        currency: 'CNY',
        maximumFractionDigits: 0,
    });
    return [
        {
            id: 'id',
            field: 'id',
            title: label('订单号', 'Order'),
            fixed: 'left',
            width: 136,
            sortable: true,
            searchable: true,
        },
        { id: 'date', field: 'date', title: label('下单日期', 'Order date'), width: 148, sortable: true },
        {
            id: 'customer',
            field: 'customer',
            title: label('客户', 'Customer'),
            width: 200,
            sortable: true,
            searchable: true,
            filterable: true,
        },
        {
            id: 'product',
            field: 'product',
            title: label('商品', 'Product'),
            width: 160,
            sortable: true,
            searchable: true,
        },
        { id: 'units', field: 'units', title: label('数量', 'Units'), width: 100, sortable: true, align: 'right' },
        {
            id: 'amount',
            field: 'amount',
            title: label('金额', 'Amount'),
            width: 152,
            sortable: true,
            align: 'right',
            format: currency.format,
        },
        {
            id: 'status',
            field: 'status',
            title: label('状态', 'Status'),
            width: 148,
            sortable: true,
            searchable: true,
            filterable: true,
            cellSlot: 'status',
        },
    ];
});
const query = ref(
    createQuery({
        pageSize: 5,
        sort: [
            { column: 'date', direction: 'desc' },
            { column: 'amount', direction: 'desc' },
        ],
    }),
);
const selectedKeys = ref<RowKey[]>([]);
const summaries: SummarySpec[] = [
    { id: 'pageAmount', column: 'amount', op: 'sum', scope: 'page' },
    { id: 'filteredAmount', column: 'amount', op: 'sum', scope: 'filtered' },
];
</script>

<template>
    <prism-data-grid
        v-model:query="query"
        v-model:selected-keys="selectedKeys"
        row-key="id"
        :rows="rows"
        :columns="columns"
        :page-sizes="[5, 10, 25]"
        :summaries="summaries"
        selection="multiple"
        allow-export
    >
        <template #toolbar>
            <output>{{ label('已选订单：', 'Selected orders:') }} {{ selectedKeys.length }}</output>
        </template>
        <template #status="{ row, text }">
            <a-tag :color="row.color">{{ text }}</a-tag>
        </template>
    </prism-data-grid>
</template>
