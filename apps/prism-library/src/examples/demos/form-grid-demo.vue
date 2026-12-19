<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    useI18n,
    SysUiForm,
    SysUiDataGrid,
    SysUiDialog,
    SysUiButton,
    SysUiTag,
    SysUiRadio,
    SysUiRadioGroup,
    createQuery,
    fieldFor,
    type GridColumn,
    type SubmitAction,
} from '@prism/ui';
import type { Task } from '@prism/mock';
const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
type Draft = Pick<Task, 'title' | 'priority' | 'done'>;
const options = [
    { value: 'high', label: '高', labelEn: 'High' },
    { value: 'normal', label: '普通', labelEn: 'Normal' },
    { value: 'low', label: '低', labelEn: 'Low' },
];
const field = fieldFor<Draft>();
const fields = computed(() => [
    field({
        path: 'title',
        label: label('任务名称', 'Task name'),
        span: 2,
        editor: { kind: 'input', placeholder: label('例如，复核月报', 'Review the monthly report'), maxLength: 80 },
        rules: [{ required: true }],
    }),
    field({ path: 'priority', label: label('优先级', 'Priority'), editor: { kind: 'custom', slot: 'priority' } }),
    field({ path: 'done', label: label('已完成', 'Completed'), editor: { kind: 'switch' } }),
]);
const rows = ref<Task[]>(
    Array.from(
        { length: 12 },
        (_, i) =>
            ({
                id: i + 1,
                title: `Sprint ${i + 1}`,
                priority: i % 3 === 0 ? 'high' : 'normal',
                done: i % 4 === 0,
            }) as Task,
    ),
);
let nextId = 13;
const query = ref(createQuery({ pageSize: 5 }));
const opened = ref(false);
const editing = ref<number>();
const draft = ref<Draft>({ title: '', priority: 'normal', done: false });
const columns = computed<GridColumn<Task>[]>(() => [
    {
        id: 'title',
        field: 'title',
        title: label('任务名称', 'Task name'),
        searchable: true,
        sortable: true,
        width: 200,
    },
    {
        id: 'priority',
        field: 'priority',
        title: label('优先级', 'Priority'),
        sortable: true,
        width: 110,
        format: (key) => {
            const option = options.find((item) => item.value === key)!;
            return label(option.label, option.labelEn);
        },
    },
    { id: 'done', field: 'done', title: label('状态', 'Status'), cellSlot: 'status', width: 120 },
    { id: 'edit', field: 'id', title: label('操作', 'Actions'), cellSlot: 'edit', width: 100 },
]);
function edit(row?: Readonly<Task>) {
    editing.value = row?.id;
    draft.value = row
        ? { title: row.title, priority: row.priority, done: row.done }
        : { title: '', priority: 'normal', done: false };
    opened.value = true;
}
const save: SubmitAction<Draft> = async ({ model, activePaths }, signal) => {
    signal.throwIfAborted();
    const keys = ['title', 'priority', 'done'] as const;
    if (!keys.every((key) => activePaths.includes(key))) {
        throw new Error('Missing field');
    }
    const saved = { title: model.title.trim(), priority: model.priority, done: model.done };
    if (editing.value === undefined) {
        rows.value = [{ ...saved, id: nextId++ }, ...rows.value];
        query.value = createQuery({ pageSize: query.value.pageSize });
    } else {
        rows.value = rows.value.map((row) => (row.id === editing.value ? { ...row, ...saved } : row));
    }
    return saved;
};
</script>

<template>
    <sys-ui-data-grid v-model:query="query" :rows="rows" row-key="id" :columns="columns" :page-sizes="[5, 10]">
        <template #toolbar>
            <sys-ui-button variant="primary" @click="edit()">{{ label('新建任务', 'New task') }}</sys-ui-button>
        </template>
        <template #status="{ row }"
            ><sys-ui-tag :tone="row.done ? 'primary' : 'neutral'">{{
                row.done ? label('已完成', 'Done') : label('待处理', 'Open')
            }}</sys-ui-tag></template
        >
        <template #edit="{ row }"
            ><sys-ui-button size="sm" variant="text" @click="edit(row)">{{
                label('编辑', 'Edit')
            }}</sys-ui-button></template
        >
    </sys-ui-data-grid>
    <sys-ui-dialog
        v-model:open="opened"
        :title="editing ? label('编辑任务', 'Edit task') : label('新建任务', 'New task')"
    >
        <sys-ui-form
            :initial-values="draft"
            :fields="fields"
            :columns="2"
            :submit-action="save"
            @success="opened = false"
            @cancel="opened = false"
        >
            <template #priority="{ control }">
                <sys-ui-radio-group v-bind="control">
                    <sys-ui-radio v-for="option in options" :key="option.value" :value="option.value">{{
                        label(option.label, option.labelEn)
                    }}</sys-ui-radio>
                </sys-ui-radio-group>
            </template>
            <template #actions="{ submitting, cancel }">
                <sys-ui-button native-type="submit" variant="primary" :loading="submitting">{{
                    label('保存', 'Save')
                }}</sys-ui-button>
                <sys-ui-button @click="cancel()">{{ label('取消', 'Cancel') }}</sys-ui-button>
            </template>
        </sys-ui-form>
    </sys-ui-dialog>
</template>
