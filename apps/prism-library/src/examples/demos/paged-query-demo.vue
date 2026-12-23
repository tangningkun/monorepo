<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import {
    applyGridFilters,
    createQuery,
    fieldFor,
    PrismForm,
    PrismDataGrid,
    runGridQuery,
    useI18n,
    type FormHandle,
    type GridColumn,
    type GridLoad,
    type GridQuery,
    type SubmitPayload,
} from '@prism/ui';

const { locale } = useI18n();
const initial = { route: '' };
const form = ref<FormHandle<typeof initial>>();
const field = fieldFor<typeof initial>();
const fields = computed(() => [
    field({
        path: 'route',
        label: locale.value === 'en' ? 'Destination' : '目的地',
        editor: { kind: 'input', placeholder: 'SIN / HKG' },
    }),
]);
const shipments = Array.from({ length: 14 }, (_, index) => ({ id: 101 + index, route: index % 2 ? 'HKG' : 'SIN' }));
type Shipment = (typeof shipments)[number];
const columns = computed<GridColumn<Shipment>[]>(() => [
    { id: 'id', field: 'id', title: 'ID', sortable: true },
    { id: 'route', field: 'route', title: locale.value === 'en' ? 'Destination' : '目的地' },
]);
const query = ref(createQuery({ pageSize: 4 }));
const reads = ref(0);
/** 只有提交时才把表单草稿转换成单次查询，保留已选排序和每页条数。 */
function apply({ model }: SubmitPayload<typeof initial>) {
    const value = model.route.trim();
    query.value = applyGridFilters(query.value, {
        filter: value ? { column: 'route', op: 'contains', value } : undefined,
    });
}
/** 由表格清除筛选时同步重置表单；普通翻页和排序不改草稿。 */
function update(next: GridQuery) {
    if (query.value.filter && !next.filter) {
        form.value?.reset();
    }
    query.value = next;
}
/** 按已提交的请求快照返回当前页及准确的匹配总数。 */
const load: GridLoad<Shipment> = async (request, signal) => {
    reads.value++;
    await mockDelay(220, signal);
    const { rows, total } = runGridQuery(shipments, columns.value, request);
    return { rows, total };
};
</script>

<template>
    <prism-form
        ref="form"
        :fields="fields"
        :initial-values="initial"
        @submit="apply"
        @reset="query = applyGridFilters(query)"
    >
        <template #actions="{ reset }">
            <a-button html-type="submit" type="primary">{{ locale === 'en' ? 'Apply' : '查询' }}</a-button>
            <a-button @click="reset()">{{ locale === 'en' ? 'Reset' : '重置' }}</a-button>
            <output>{{ locale === 'en' ? 'Requests' : '请求次数' }} · {{ reads }}</output>
        </template>
    </prism-form>
    <prism-data-grid
        :query="query"
        :load="load"
        :columns="columns"
        row-key="id"
        :page-sizes="[4, 8]"
        :column-chooser="false"
        @update:query="update"
    />
</template>
