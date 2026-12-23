<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Modal as AModal, Switch as ASwitch, Tag as ATag } from 'ant-design-vue';
import {
    createQuery,
    fieldFor,
    PrismDataGrid,
    PrismForm,
    useDialogFocus,
    useI18n,
    useOverlayOpen,
    type FormHandle,
    type GridColumn,
    type SubmitAction,
} from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

interface ProductDraft {
    name: string;
    price: number | null;
    active: boolean;
}
type Product = { id: number } & ProductDraft;

const { locale } = useI18n();
/** 仅替换显示文案，不改变记录键和草稿。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const sample: Product[] = [
    { id: 1, name: 'Atlas', price: 120, active: true },
    { id: 2, name: 'Beacon', price: 0, active: true },
    { id: 3, name: 'Cedar', price: 45, active: false },
    { id: 4, name: 'Delta', price: 85, active: true },
];
const blank: ProductDraft = { name: '', price: null, active: true };
const rows = ref([...sample]);
let nextId = sample.length + 1;
const query = ref(createQuery({ pageSize: 3 }));
const readonly = ref(false);
const viewing = ref(false);
const editor = useOverlayOpen();
const deleting = useOverlayOpen();
const editing = ref<Product>();
const target = ref<Product>();
const draft = ref<ProductDraft>(blank);
const form = ref<FormHandle<ProductDraft>>();
const safeDelete = ref<InstanceType<typeof AButton>>();
const restoreEditorFocus = useDialogFocus(
    () => editor.value,
    () => form.value?.focus('name') ?? false,
);
const restoreDeleteFocus = useDialogFocus(
    () => deleting.value,
    () => {
        const button = safeDelete.value?.$el;
        if (button instanceof HTMLElement) {
            button.focus();
            return button.matches(':focus');
        }
        return false;
    },
);

const field = fieldFor<ProductDraft>();
const fields = computed(() => [
    field({
        path: 'name',
        label: label('商品名称', 'Product name'),
        editor: { kind: 'input', maxLength: 60 },
        rules: [
            { required: true, validate: (value) => !!value.trim() || label('请输入商品名称', 'Enter a product name') },
        ],
    }),
    field({
        path: 'price',
        label: label('单价（元）', 'Price (CNY)'),
        editor: { kind: 'number', min: 0, precision: 2 },
        rules: [{ required: true }],
    }),
    field({ path: 'active', label: label('在售', 'Active'), editor: { kind: 'switch' } }),
]);
const columns = computed<GridColumn<Product>[]>(() => [
    { id: 'name', field: 'name', title: label('商品名称', 'Product name'), width: 152 },
    { id: 'price', field: 'price', title: label('单价（元）', 'Price (CNY)'), width: 108 },
    { id: 'active', field: 'active', title: label('状态', 'Status'), cellSlot: 'status', width: 95 },
    { id: 'actions', title: label('操作', 'Actions'), cellSlot: 'actions', width: 220 },
]);

/** 打开同一表单的查看或编辑模式，复制记录以隔离未提交的值。 */
function open(row?: Readonly<Product>, view = false) {
    if (!view && readonly.value) {
        return;
    }
    viewing.value = view;
    editing.value = row;
    draft.value = row ? { name: row.name, price: row.price, active: row.active } : { ...blank };
    editor.value = true;
}

/** 仅在仍处于该次保存时提交一次，校验或模拟失败由 PrismForm 保留草稿并提示。 */
const save: SubmitAction<ProductDraft> = async ({ model }, signal) => {
    const id = editing.value?.id;
    await wait(signal);
    if (readonly.value || viewing.value) {
        throw new Error('Read-only sample');
    }
    const saved = { ...model, name: model.name.trim() };
    if (id === undefined) {
        rows.value = [{ id: nextId++, ...saved }, ...rows.value];
        query.value = createQuery({ pageSize: query.value.pageSize });
    } else {
        rows.value = rows.value.map((row) => (row.id === id ? { id, ...saved } : row));
    }
    return saved;
};

/** 只暂存要删除的行；取消不会变更记录。 */
function confirmRemoval(row: Product) {
    if (!readonly.value) {
        target.value = row;
        deleting.value = true;
    }
}

/** 让本地表格查询在删除末页后自动校正页码。 */
function remove() {
    if (!readonly.value && target.value) {
        rows.value = rows.value.filter(({ id }) => id !== target.value?.id);
    }
    deleting.value = false;
}

/** 恢复此页面的样本、编号和控件状态，不涉及其他页面或会话。 */
function reset() {
    form.value?.cancel();
    editor.value = deleting.value = readonly.value = failNext.value = false;
    rows.value = [...sample];
    nextId = sample.length + 1;
    query.value = createQuery({ pageSize: 3 });
}
</script>

<template>
    <article id="template-crud" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('增删改查', 'CRUD workspace')"
            :description="
                label(
                    '在商品样本上练习新建、编辑、查看和删除。失败开关只影响下一次保存。',
                    'Create, edit, view, and delete sample products. The failure switch applies to the next save.',
                )
            "
            @reset="reset"
        />
        <prism-data-grid
            v-model:query="query"
            :rows="rows"
            :columns="columns"
            row-key="id"
            :page-sizes="[]"
            :column-chooser="false"
        >
            <template #toolbar>
                <a-button type="primary" :disabled="readonly" @click="open()">{{
                    label('新建商品', 'New product')
                }}</a-button>
                <label class="inline-flex items-center gap-2">
                    <a-switch v-model:checked="readonly" :aria-label="label('只读模式', 'Read-only mode')" />
                    {{ label('只读模式', 'Read-only mode') }}
                </label>
            </template>
            <template #status="{ row }">
                <a-tag :color="row.active ? 'blue' : 'default'">{{
                    row.active ? label('在售', 'Active') : label('下架', 'Inactive')
                }}</a-tag>
            </template>
            <template #actions="{ row }">
                <div class="flex flex-wrap gap-1">
                    <a-button type="text" size="small" @click="open(row, true)">{{ label('查看', 'View') }}</a-button>
                    <a-button type="link" size="small" :disabled="readonly" @click="open(row)">{{
                        label('编辑', 'Edit')
                    }}</a-button>
                    <a-button danger type="text" size="small" :disabled="readonly" @click="confirmRemoval(row)">{{
                        label('删除', 'Delete')
                    }}</a-button>
                </div>
            </template>
        </prism-data-grid>
        <a-modal
            v-model:open="editor"
            :title="
                viewing
                    ? label('查看商品', 'View product')
                    : editing
                      ? label('编辑商品', 'Edit product')
                      : label('新建商品', 'New product')
            "
            :after-close="restoreEditorFocus"
            :focus-trigger-after-close="false"
            :mask-closable="false"
            :footer="null"
            destroy-on-close
        >
            <prism-form
                v-if="editor"
                ref="form"
                :fields="fields"
                :initial-values="draft"
                :readonly="viewing || readonly"
                :submit-action="save"
                @success="editor = false"
                @cancel="editor = false"
            >
                <template #actions="{ cancel, submitting }">
                    <a-button v-if="!viewing && !readonly" html-type="submit" type="primary" :loading="submitting">{{
                        label('保存', 'Save')
                    }}</a-button>
                    <a-button @click="cancel()">{{
                        viewing ? label('关闭', 'Close') : label('取消', 'Cancel')
                    }}</a-button>
                </template>
            </prism-form>
        </a-modal>
        <a-modal
            v-model:open="deleting"
            :title="label('确认删除商品', 'Delete product?')"
            :after-close="restoreDeleteFocus"
            :focus-trigger-after-close="false"
            destroy-on-close
        >
            <p>{{ target?.name }}</p>
            <template #footer>
                <a-button ref="safeDelete" @click="deleting = false">{{ label('取消', 'Cancel') }}</a-button>
                <a-button danger type="primary" @click="remove">{{ label('确认删除', 'Delete product') }}</a-button>
            </template>
        </a-modal>
    </article>
</template>
