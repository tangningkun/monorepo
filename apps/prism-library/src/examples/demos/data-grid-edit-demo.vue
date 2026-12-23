<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Modal as AModal, Select as ASelect } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import {
    localGridSaveResult,
    PrismDataGrid,
    useDialogFocus,
    useI18n,
    useOverlayOpen,
    type GridColumn,
    type GridEditing,
    type GridSave,
} from '@prism/ui';

interface StockItem {
    id: number;
    sku: string;
    quantity: number;
    active: boolean;
}

const { locale } = useI18n();
/** 按当前语言选择库存编辑界面的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const rows = ref<StockItem[]>([
    { id: 101, sku: 'KB-012', quantity: 36, active: true },
    { id: 102, sku: 'MS-205', quantity: 18, active: true },
    { id: 103, sku: 'HD-430', quantity: 0, active: false },
]);
let nextId = 104;
type EditMode = GridEditing<StockItem>['mode'];
const mode = ref<EditMode>('batch');
const grid = ref<{ hasDraft: boolean; isSaving: boolean; cancelChanges: () => void }>();
const pendingMode = ref<EditMode>();
const modeOpen = useOverlayOpen();
const confirmOpen = useOverlayOpen(cancelModeSwitch);
const modeField = ref<HTMLElement>();
const keepAction = ref<HTMLElement>();
const restoreFocus = useDialogFocus(
    () => confirmOpen.value,
    () => {
        const button = keepAction.value?.querySelector('button');
        button?.focus({ preventScroll: true });
        return !!button?.matches(':focus');
    },
);

/** 撤销切换请求并关闭确认，不修改草稿。 */
function cancelModeSwitch() {
    pendingMode.value = undefined;
    confirmOpen.value = false;
}

/** 保存期间不切换；有草稿时保留当前模式直到用户确认。 */
function requestMode(value: unknown) {
    if (
        (value !== 'batch' && value !== 'row' && value !== 'popup' && value !== 'cell') ||
        value === mode.value ||
        grid.value?.isSaving
    ) {
        return;
    }
    if (!grid.value?.hasDraft) {
        mode.value = value;
        return;
    }
    modeOpen.value = false;
    pendingMode.value = value;
    modeField.value?.querySelector('input')?.focus({ preventScroll: true });
    confirmOpen.value = true;
}

/** 先明确丢弃未保存的数据，再重建目标模式的表格。 */
function discardAndSwitch() {
    if (pendingMode.value && !grid.value?.isSaving) {
        grid.value?.cancelChanges();
        mode.value = pendingMode.value;
        cancelModeSwitch();
    }
}
const modeOptions = computed(() => [
    { value: 'batch', label: label('批量', 'Batch') },
    { value: 'row', label: label('行内', 'Row') },
    { value: 'popup', label: label('弹窗', 'Popup') },
    { value: 'cell', label: label('单元格', 'Cell') },
]);
const editing = computed<GridEditing<StockItem>>(() => ({
    mode: mode.value,
    allowAdd: true,
    allowUpdate: true,
    allowDelete: true,
    createRow: () => ({ id: nextId++, sku: '', quantity: 1, active: true }),
}));
/** 模拟可取消的保存等待；数据仍由表格把已校验的变更合并到本地列表。 */
const save: GridSave<StockItem> = async (changes, signal) => {
    await mockDelay(600, signal);
    return localGridSaveResult(changes);
};
const columns = computed<GridColumn<StockItem>[]>(() => [
    { id: 'id', field: 'id', title: 'ID', width: 80, editable: false },
    {
        id: 'sku',
        field: 'sku',
        title: label('货号', 'SKU'),
        editor: 'text',
        editable: true,
        required: true,
        validate: (value) =>
            typeof value === 'string' && /^[A-Z]{2}-\d{3}$/.test(value)
                ? undefined
                : label('请按 KB-012 的格式输入货号', 'Use the format KB-012'),
    },
    {
        id: 'quantity',
        field: 'quantity',
        title: label('库存', 'Quantity'),
        editor: 'number',
        editable: true,
        required: true,
        validate: (value) =>
            typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
                ? undefined
                : label('库存必须为非负整数', 'Enter a whole number of zero or more'),
    },
    {
        id: 'active',
        field: 'active',
        title: label('在售', 'On sale'),
        editor: 'checkbox',
        editable: true,
        format: (value) => (value ? label('是', 'Yes') : label('否', 'No')),
    },
]);
const committed = computed(() =>
    rows.value
        .map(({ sku, quantity, active }) => `${sku} × ${quantity}${active ? '' : label('（已下架）', ' (off sale)')}`)
        .join(' · '),
);
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <label ref="modeField" class="flex flex-wrap items-center gap-1.5">
            {{ label('编辑模式', 'Edit mode') }}
            <a-select
                :value="mode"
                :open="modeOpen"
                :disabled="grid?.isSaving"
                class="w-28"
                :options="modeOptions"
                :aria-label="label('编辑模式', 'Edit mode')"
                @dropdown-visible-change="modeOpen = $event && !confirmOpen"
                @change="requestMode"
            />
        </label>
        <prism-data-grid
            ref="grid"
            :key="mode"
            v-model:rows="rows"
            row-key="id"
            :columns="columns"
            :editing="editing"
            :save="save"
            :paging="false"
            :column-chooser="false"
        />
        <a-modal
            :open="confirmOpen"
            destroy-on-close
            :title="label('切换编辑模式', 'Switch edit mode')"
            :focus-trigger-after-close="false"
            :after-close="restoreFocus"
            @cancel="cancelModeSwitch"
        >
            {{ label('当前库存修改尚未保存。', 'Inventory changes have not been saved.') }}
            <template #footer>
                <div ref="keepAction" class="flex flex-wrap justify-end gap-2">
                    <a-button @click="cancelModeSwitch">{{ label('继续编辑', 'Keep editing') }}</a-button>
                    <a-button danger @click="discardAndSwitch">{{
                        label('放弃并切换', 'Discard and switch')
                    }}</a-button>
                </div>
            </template>
        </a-modal>
        <output class="wrap-anywhere text-(--m-secondary)"
            >{{ label('已保存库存：', 'Saved inventory:') }} {{ committed || '—' }}</output
        >
    </div>
</template>
