<script setup lang="ts">
import { computed, onActivated, onDeactivated, onScopeDispose, ref, shallowReactive, watch } from 'vue';
import { Alert as AAlert, Button as AButton, Spin as ASpin } from 'ant-design-vue';
import { createQuery, PrismDataGrid, useI18n, type GridColumn, type RowKey } from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

type Line = { sku: string; units: number };
type Detail =
    { status: 'loading'; controller: AbortController } | { status: 'error' } | { status: 'ready'; lines: Line[] };
const { locale } = useI18n();
/** 按当前语言显示主行和明细的状态。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const orders = [
    {
        id: 'SO-201',
        customer: 'Atlas',
        lines: [
            { sku: 'AT-01', units: 2 },
            { sku: 'AT-02', units: 5 },
        ],
    },
    { id: 'SO-202', customer: 'Beacon', lines: [{ sku: 'BE-01', units: 8 }] },
    { id: 'SO-203', customer: 'Cedar', lines: [] },
    { id: 'SO-204', customer: 'Delta', lines: [{ sku: 'DE-01', units: 3 }] },
    { id: 'SO-205', customer: 'Echo', lines: [{ sku: 'EC-01', units: 12 }] },
];
type Order = (typeof orders)[number];
const columns = computed<GridColumn<Order>[]>(() => [
    { id: 'id', field: 'id', title: label('订单号', 'Order number'), width: 120 },
    { id: 'customer', field: 'customer', title: label('客户', 'Customer'), width: 155 },
]);
const query = ref(createQuery({ pageSize: 3 }));
const expanded = ref<RowKey[]>([]);
const details = shallowReactive(new Map<RowKey, Detail>());
const reads = ref(0);

/** 仅从当前父键的已完成请求中读取明细。 */
function loadedLines(key: RowKey) {
    const detail = details.get(key);
    return detail?.status === 'ready' ? detail.lines : undefined;
}

/** 一行只保留一个在途请求，等待完成前收起会阻止写回。 */
async function load(order: Order) {
    const previous = details.get(order.id);
    if (previous?.status === 'loading' || previous?.status === 'ready') {
        return;
    }
    const controller = new AbortController();
    details.set(order.id, { status: 'loading', controller });
    reads.value++;
    try {
        await wait(controller.signal, order.id === 'SO-201' ? 1_400 : 260);
        details.set(order.id, { status: 'ready', lines: order.lines });
    } catch {
        if (!controller.signal.aborted) {
            details.set(order.id, { status: 'error' });
        }
    }
}

/** 关闭的行保留已完成明细，但未完成的请求和错误不随行复用。 */
function cancel(keep: readonly RowKey[] = []) {
    for (const [key, detail] of details) {
        if (!keep.includes(key) && detail.status !== 'ready') {
            details.delete(key);
            if (detail.status === 'loading') {
                detail.controller.abort();
            }
        }
    }
}

/** 只读取本次新增的展开行，失败的旧行保留自己的重试入口。 */
function setExpanded(keys: RowKey[]) {
    const previous = expanded.value;
    expanded.value = keys;
    cancel(keys);
    for (const order of orders) {
        if (keys.includes(order.id) && !previous.includes(order.id)) {
            void load(order);
        }
    }
}

watch(
    () => query.value.page,
    () => {
        setExpanded([]);
        details.clear();
    },
    { flush: 'sync' },
);
onDeactivated(() => cancel());
onActivated(() => {
    for (const order of orders) {
        if (expanded.value.includes(order.id) && !details.has(order.id)) {
            void load(order);
        }
    }
});
onScopeDispose(() => cancel());

/** 清空已缓存明细及计数，回到首页。 */
function restore() {
    setExpanded([]);
    details.clear();
    failNext.value = false;
    reads.value = 0;
    query.value = createQuery({ pageSize: 3 });
}
</script>

<template>
    <article id="template-master-detail" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('主从表', 'Master and detail')"
            :description="
                label(
                    '每张订单单独加载明细；收起或翻页会取消尚未完成的读取。',
                    'Each order loads its own detail. Collapsing a row or changing pages cancels its pending read.',
                )
            "
            @reset="restore"
        />
        <prism-data-grid
            v-model:query="query"
            :expanded-keys="expanded"
            :rows="orders"
            :columns="columns"
            row-key="id"
            :page-sizes="[]"
            :column-chooser="false"
            @update:expanded-keys="setExpanded"
        >
            <template #toolbar
                ><output>{{ label('明细请求', 'Detail requests') }} · {{ reads }}</output></template
            >
            <template #detail="{ row, key }">
                <section
                    :aria-label="`${label('订单明细', 'Order detail')} ${key}`"
                    class="grid min-w-0 gap-2 wrap-anywhere"
                >
                    <strong>{{ key }} · {{ row.customer }}</strong>
                    <p
                        v-if="details.get(key)?.status === 'loading'"
                        role="status"
                        class="inline-flex items-center gap-2"
                    >
                        <a-spin size="small" />{{ label('正在读取明细', 'Loading details') }}
                    </p>
                    <a-alert
                        v-else-if="details.get(key)?.status === 'error'"
                        type="error"
                        show-icon
                        :message="label('明细读取失败', 'Could not load details')"
                    >
                        <template #action
                            ><a-button size="small" @click="load(row)">{{
                                label('重试明细', 'Retry details')
                            }}</a-button></template
                        >
                    </a-alert>
                    <template v-else-if="details.get(key)?.status === 'ready'">
                        <ul v-if="loadedLines(key)?.length" class="grid gap-1">
                            <li v-for="line in loadedLines(key)" :key="line.sku">
                                {{ line.sku }} · {{ line.units }} {{ label('件', 'units') }}
                            </li>
                        </ul>
                        <p v-else role="status">{{ label('这张订单没有明细', 'This order has no details') }}</p>
                    </template>
                </section>
            </template>
        </prism-data-grid>
    </article>
</template>
