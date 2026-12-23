<script setup lang="ts">
import { computed, nextTick, onDeactivated, onScopeDispose, ref } from 'vue';
import { Button as AButton, Empty as AEmpty, Input as AInput, Tree as ATree } from 'ant-design-vue';
import {
    applyGridFilters,
    createQuery,
    PrismDataGrid,
    useI18n,
    useTreeSearch,
    useTreeState,
    type GridColumn,
    type GridLoad,
    type GridQuery,
    type OptionKey,
    type RowKey,
    type TreeBranch,
} from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

const { locale } = useI18n();
/** 本地化完整路径中的显示名称，不改变路径键。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const { treeData } = useTreeState({
    options: [
        {
            value: 'east',
            label: '东区仓',
            labelEn: 'East depot',
            children: [
                { value: 'packing', label: '包装区', labelEn: 'Packing' },
                { value: 'cold', label: '冷藏区', labelEn: 'Cold storage' },
            ],
        },
        {
            value: 'south',
            label: '南区仓',
            labelEn: 'South depot',
            children: [
                { value: 'packing', label: '包装区', labelEn: 'Packing' },
                { value: 'returns', label: '退货区', labelEn: 'Returns' },
            ],
        },
    ],
});
const { query: search, results, expandedKeys, reset: resetSearch } = useTreeSearch(() => treeData.value);
const panelsOpen = ref(false);
const pathHeading = ref<HTMLElement>();
const selected = ref<RowKey[]>([]);
const expanded = ref<RowKey[]>([]);
const active = ref<TreeBranch>();
const nodes = computed(() => treeData.value.flatMap((root) => [root, ...(root.children ?? [])]));
const activePath = computed(() => {
    const node = active.value;
    const root = treeData.value.find(({ path }) => path[0] === node?.path[0]);
    const names = root && node ? (root.key === node.key ? [root] : [root, node]) : [];
    return names.length
        ? names.map((entry) => label(entry.label, entry.labelEn)).join(' / ')
        : label('全部分区', 'All zones');
});
const stock = treeData.value.flatMap((depot, i) =>
    (depot.children ?? []).flatMap((zone, j) =>
        Array.from({ length: 5 }, (_, index) => ({
            id: `${i === 0 ? 'E' : 'S'}${j + 1}-${index + 1}`,
            item: ['Atlas', 'Beacon', 'Cedar', 'Delta', 'Echo'][index],
            quantity: (i + 1) * (index + j),
            source: zone.path,
        })),
    ),
);
type Stock = (typeof stock)[number];
const columns = computed<GridColumn<Stock>[]>(() => [
    { id: 'id', field: 'id', title: label('库存编号', 'Stock ID'), width: 115 },
    { id: 'item', field: 'item', title: label('商品', 'Product'), width: 140 },
    { id: 'quantity', field: 'quantity', title: label('数量', 'Quantity'), width: 90, align: 'right' },
]);
const query = ref(createQuery({ pageSize: 3 }));
const ignored = ref('');
const sampleRevision = ref(0);
let lifetime = new AbortController();

/** 根据请求中的完整路径选中数据源，记录被表格丢弃的迟到响应。 */
const load: GridLoad<Stock> = async ({ query: snapshot }, signal) => {
    // 东区模拟不支持按查询取消的读取，故意晚到；停用页面仍会统一中止等待。
    const source = nodes.value.find(({ key }) => key === snapshot.search)?.path;
    if (snapshot.search && !source) {
        throw new Error('Unknown stock zone');
    }
    const slow = source?.[0] === 'east';
    await wait(slow ? lifetime.signal : signal, slow ? 1_200 : 180);
    const matching = source ? stock.filter((row) => source.every((key, i) => row.source[i] === key)) : stock;
    if (signal.aborted && source) {
        ignored.value = source.join('/');
    }
    const from = (snapshot.page - 1) * snapshot.pageSize;
    return { rows: matching.slice(from, from + snapshot.pageSize), total: matching.length };
};

/** 只在真正换源时原子化回到首页，保留搜索树之外的原始路径。 */
async function select(keys: OptionKey[]) {
    const key = keys[0];
    const node = nodes.value.find((entry) => entry.key === key);
    if (node?.key !== active.value?.key) {
        active.value = node;
        selected.value = [];
        expanded.value = [];
        query.value = applyGridFilters(query.value, { search: node?.key });
    }

    if (panelsOpen.value) {
        panelsOpen.value = false;
        await nextTick();
        pathHeading.value?.focus();
    }
}

/** 表格清空筛选时同步树选择；保留分页的普通变更。 */
function update(next: GridQuery) {
    if (next.search !== query.value.search) {
        void select([]);
    } else {
        query.value = next;
    }
}

/** 同时停止不支持按查询取消的样本读取；重开时使用新信号。 */
function stop() {
    lifetime.abort();
    lifetime = new AbortController();
}
onDeactivated(stop);
onScopeDispose(stop);

/** 清除当前分区及查询实例，包括未完成的样本请求。 */
function restore() {
    stop();
    failNext.value = panelsOpen.value = false;
    resetSearch();
    ignored.value = '';
    active.value = undefined;
    selected.value = expanded.value = [];
    query.value = createQuery({ pageSize: 3 });
    sampleRevision.value++;
}
</script>

<template>
    <article id="template-tree-grid" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('左树右表', 'Tree and table')"
            :description="
                label(
                    '库存按仓库完整路径查询。东区故意响应较慢，可切到南区观察结果是否串行。',
                    'Stock is queried by its full depot path. East responds slowly; switch to South to see that results stay separate.',
                )
            "
            @reset="restore"
        />
        <div class="grid min-w-0 gap-4 min-[1100px]:grid-cols-[minmax(11rem,15rem)_minmax(0,1fr)]">
            <aside class="m-card grid min-w-0 content-start gap-3 p-3" :aria-label="label('库存分区', 'Stock zones')">
                <a-button
                    class="min-[1100px]:hidden"
                    :aria-expanded="panelsOpen"
                    aria-controls="template-zones"
                    @click="panelsOpen = !panelsOpen"
                    >{{ panelsOpen ? label('收起分区', 'Hide zones') : label('选择分区', 'Choose zone') }}</a-button
                >
                <div
                    id="template-zones"
                    class="min-w-0 gap-2 min-[1100px]:grid"
                    :class="panelsOpen ? 'grid' : 'hidden'"
                >
                    <a-input
                        v-model:value="search"
                        allow-clear
                        type="search"
                        :aria-label="label('查找分区', 'Find a zone')"
                    />
                    <a-tree
                        v-if="results.length"
                        v-model:expanded-keys="expandedKeys"
                        class="focus-within:outline-2 focus-within:outline-(--m-primary)"
                        :selected-keys="active ? [active.key] : []"
                        :tree-data="results"
                        :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
                        :active-key="results[0].key"
                        :motion="null"
                        @select="select"
                    />
                    <a-empty v-else :description="label('没有匹配分区', 'No matching zones')" />
                    <a-button size="small" @click="select([])">{{ label('全部分区', 'All zones') }}</a-button>
                </div>
            </aside>
            <section class="grid min-w-0 content-start gap-2">
                <h2 ref="pathHeading" class="m-title wrap-anywhere" tabindex="-1">{{ activePath }}</h2>
                <prism-data-grid
                    :key="sampleRevision"
                    v-model:selected-keys="selected"
                    v-model:expanded-keys="expanded"
                    :query="query"
                    :load="load"
                    :columns="columns"
                    row-key="id"
                    selection="multiple"
                    :page-sizes="[]"
                    :column-chooser="false"
                    @update:query="update"
                >
                    <template #toolbar>
                        <output>{{ label('已忽略的旧响应', 'Discarded response') }} · {{ ignored || '—' }}</output>
                    </template>
                    <template #detail="{ row }"
                        ><strong>{{ row.id }}</strong> · {{ row.item }} · {{ row.quantity }}</template
                    >
                </prism-data-grid>
            </section>
        </div>
    </article>
</template>
