<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    Button as AButton,
    Modal as AModal,
    Radio as ARadio,
    RadioGroup as ARadioGroup,
    Tag as ATag,
} from 'ant-design-vue';
import {
    useI18n,
    useDialogFocus,
    useOverlayOpen,
    type FormHandle,
    PrismForm,
    PrismDataGrid,
    createQuery,
    fieldFor,
    type GridColumn,
    type SubmitAction,
} from '@prism/ui';
import type { Task } from '@prism/domain';
const { locale } = useI18n();
/** 按当前语言选择任务表格和编辑表单的中文或英文文案。 */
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
const opened = useOverlayOpen();
const form = ref<FormHandle<Draft>>();
const restoreFocus = useDialogFocus(
    () => opened.value,
    () => form.value?.focus('title') ?? false,
);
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
/** 复制所选行的可编辑字段并打开表单；不传行时使用新任务的默认值。 */
function edit(row?: Readonly<Task>) {
    editing.value = row?.id;
    draft.value = row
        ? { title: row.title, priority: row.priority, done: row.done }
        : { title: '', priority: 'normal', done: false };
    opened.value = true;
}
/** 提交未取消且三个字段均启用时更新本地任务；新增时插到表首并重置查询，保留每页条数。 */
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
    <prism-data-grid v-model:query="query" :rows="rows" row-key="id" :columns="columns" :page-sizes="[5, 10]">
        <template #toolbar>
            <a-button type="primary" @click="edit()">{{ label('新建任务', 'New task') }}</a-button>
        </template>
        <template #status="{ row }"
            ><a-tag :color="row.done ? 'blue' : 'default'">{{
                row.done ? label('已完成', 'Done') : label('待处理', 'Open')
            }}</a-tag></template
        >
        <template #edit="{ row }"
            ><a-button size="small" type="text" @click="edit(row)">{{ label('编辑', 'Edit') }}</a-button></template
        >
    </prism-data-grid>
    <a-modal
        v-model:open="opened"
        :after-close="restoreFocus"
        :focus-trigger-after-close="false"
        :footer="null"
        destroy-on-close
        :title="editing ? label('编辑任务', 'Edit task') : label('新建任务', 'New task')"
    >
        <prism-form
            v-if="opened"
            ref="form"
            :initial-values="draft"
            :fields="fields"
            :columns="2"
            :submit-action="save"
            @success="opened = false"
            @cancel="opened = false"
        >
            <template #priority="{ control }">
                <a-radio-group v-bind="control">
                    <a-radio v-for="option in options" :key="option.value" :value="option.value">{{
                        label(option.label, option.labelEn)
                    }}</a-radio>
                </a-radio-group>
            </template>
            <template #actions="{ submitting, cancel }">
                <a-button html-type="submit" type="primary" :loading="submitting">{{ label('保存', 'Save') }}</a-button>
                <a-button @click="cancel()">{{ label('取消', 'Cancel') }}</a-button>
            </template>
        </prism-form>
    </a-modal>
</template>
