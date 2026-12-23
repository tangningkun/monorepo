<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import {
    applyGridFilters,
    createQuery,
    fieldFor,
    PrismDataGrid,
    PrismForm,
    runGridQuery,
    useI18n,
    type FormHandle,
    type GridColumn,
    type GridFilter,
    type GridLoad,
    type GridQuery,
    type RowKey,
    type SubmitPayload,
} from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

interface Filters {
    keyword: string;
    dates: [string, string] | null;
    minimum: number | null;
    paid: 'yes' | 'no' | null;
}

const { locale } = useI18n();
/** 本地化查询标签，不改变已提交的条件。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const initial: Filters = { keyword: '', dates: null, minimum: null, paid: null };
const draft = ref({ ...initial });
const showMore = ref(false);
const sampleRevision = ref(0);
const form = ref<FormHandle<Filters>>();
const field = fieldFor<Filters>();
const fields = computed(() => [
    field({ path: 'keyword', label: label('订单关键词', 'Order keyword'), editor: { kind: 'input' }, span: 2 }),
    field({
        path: 'dates',
        label: label('下单区间', 'Order dates'),
        editor: { kind: 'date', range: true },
        visible: () => showMore.value,
        span: 2,
    }),
    field({
        path: 'minimum',
        label: label('最低金额', 'Minimum amount'),
        editor: { kind: 'number', min: 0 },
        visible: () => showMore.value,
    }),
    field({
        path: 'paid',
        label: label('支付状态', 'Payment status'),
        editor: {
            kind: 'select',
            options: [
                { value: 'yes', label: '已支付', labelEn: 'Paid' },
                { value: 'no', label: '未支付', labelEn: 'Unpaid' },
            ],
        },
        visible: () => showMore.value,
    }),
]);
// 同一客户包含已支付、未支付及负金额订单，便于独立验证各条件。
const orders = Array.from({ length: 17 }, (_, index) => ({
    id: `PO-${101 + index}`,
    customer: index % 2 === 0 || index === 9 ? 'Atlas' : 'Beacon',
    date: `2026-12-${String(index + 1).padStart(2, '0')}`,
    amount: index === 16 ? -20 : index === 6 ? -10 : index * 10,
    paid: index % 2 !== 0,
}));
type Order = (typeof orders)[number];
const columns = computed<GridColumn<Order>[]>(() => [
    { id: 'id', field: 'id', title: label('订单号', 'Order number'), width: 120, sortable: true },
    { id: 'customer', field: 'customer', title: label('客户', 'Customer'), width: 110 },
    { id: 'date', field: 'date', title: label('下单日', 'Order date'), width: 130, sortable: true },
    { id: 'amount', field: 'amount', title: label('金额', 'Amount'), width: 110, align: 'right', sortable: true },
    {
        id: 'paid',
        field: 'paid',
        title: label('支付状态', 'Payment status'),
        width: 130,
        format: (value) => (value ? label('已支付', 'Paid') : label('未支付', 'Unpaid')),
    },
]);
const query = ref(createQuery({ pageSize: 4 }));
const selected = ref<RowKey[]>([]);
const reads = ref(0);

/** 收起只改变显示；仍以完整草稿生成一个已提交查询。 */
function apply({ model }: SubmitPayload<Filters>) {
    const items: GridFilter[] = [];
    const keyword = model.keyword.trim();
    if (keyword) {
        items.push({
            op: 'or',
            items: [
                { column: 'id', op: 'contains', value: keyword },
                { column: 'customer', op: 'contains', value: keyword },
            ],
        });
    }
    if (model.dates?.length) {
        items.push({ column: 'date', op: 'between', values: model.dates });
    }
    if (model.minimum !== null) {
        items.push({ column: 'amount', op: 'gte', value: model.minimum });
    }
    if (model.paid) {
        items.push({ column: 'paid', op: 'eq', value: model.paid === 'yes' });
    }
    query.value = applyGridFilters(query.value, {
        filter: items.length ? { op: 'and', items } : undefined,
    });
}

/** 表格清空条件时同时清除表单草稿；排序与翻页不改输入。 */
function update(next: GridQuery) {
    if (query.value.filter && !next.filter) {
        form.value?.reset();
    }
    query.value = next;
}

/** 从已提交的快照取得当前页和总数，不读表单中的暂存值。 */
const load: GridLoad<Order> = async (request, signal) => {
    reads.value++;
    await wait(signal);
    const { rows, total } = runGridQuery(orders, columns.value, request);
    return { rows, total };
};

/** 重建本页的查询实例，让已失败或未改变的初始查询也重新读取一次。 */
function restore() {
    failNext.value = false;
    showMore.value = false;
    selected.value = [];
    form.value?.reset();
    query.value = createQuery({ pageSize: 4 });
    reads.value = 0;
    sampleRevision.value++;
}
</script>

<template>
    <article id="template-query" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('高级查询', 'Advanced search')"
            :description="
                label(
                    '查询、排序和跨页勾选本地订单。收起高级条件不会清除草稿。',
                    'Search, sort, and select sample orders across pages. Collapsing advanced filters keeps the draft.',
                )
            "
            @reset="restore"
        />
        <section class="m-card min-w-0 p-4">
            <prism-form
                ref="form"
                v-model="draft"
                :fields="fields"
                :columns="2"
                @submit="apply"
                @reset="query = applyGridFilters(query)"
            >
                <template #actions="{ reset }">
                    <div class="flex flex-wrap items-center gap-2">
                        <a-button html-type="submit" type="primary">{{ label('查询', 'Search') }}</a-button>
                        <a-button @click="reset()">{{ label('重置', 'Reset') }}</a-button>
                        <a-button :aria-expanded="showMore" @click="showMore = !showMore">{{
                            showMore ? label('收起条件', 'Fewer filters') : label('展开条件', 'More filters')
                        }}</a-button>
                    </div>
                    <output class="wrap-anywhere">{{ label('请求次数', 'Requests') }} · {{ reads }}</output>
                </template>
            </prism-form>
        </section>
        <prism-data-grid
            :key="sampleRevision"
            v-model:selected-keys="selected"
            :query="query"
            :columns="columns"
            :load="load"
            row-key="id"
            :page-sizes="[]"
            :column-chooser="false"
            selection="multiple"
            @update:query="update"
        >
            <template #toolbar>
                <output class="wrap-anywhere"
                    >{{ label('已选订单', 'Selected orders') }} · {{ selected.join(', ') || '—' }}</output
                >
            </template>
        </prism-data-grid>
    </article>
</template>
