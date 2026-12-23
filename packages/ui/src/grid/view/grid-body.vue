<script setup lang="ts" generic="T extends object">
import { uniq } from '@prism/utils';
import { downloadText } from '@prism/utils/download';
import { computed, nextTick, onActivated, onDeactivated, readonly, ref, shallowRef, useSlots, watch } from 'vue';
import { useI18n } from '../../locales';
import { useBoundValue } from '../../foundation/model';
import { useDialogFocus } from '../../foundation/overlay';
import PrismIcon from '../../icons/prism-icon.vue';
import {
    Button as AButton,
    Checkbox as ACheckbox,
    Empty as AEmpty,
    Input as AInput,
    Modal as AModal,
    Pagination as APagination,
    Radio as ARadio,
    Select as ASelect,
    Spin as ASpin,
} from 'ant-design-vue';
import GridChooser from './grid-chooser.vue';
import GridEditor from './grid-editor.vue';
import { useGridColumns } from './columns';
import { useGridData } from './data';
import { useGridSelection } from './selection';
import { useGridEditing } from './editing';
import { useQueryControls } from './query-controls';
import { useGridSize, useGridViewport } from './viewport';
import { cellText, columnValue, createQuery, rowIdentity } from '../core/query';
import { isDataColumn } from '../core/layout';
import { usesColumn } from '../core/interactions';
import { gridCsv, exportRows } from '../core/csv';
import type {
    GridChange,
    GridColumn,
    GridColumnState,
    GridEditing,
    GridExportOptions,
    GridIssue,
    GridLoad,
    GridQuery,
    GridRequest,
    GridResult,
    GridSave,
    GridSelectionChange,
    GridVirtual,
    RowIdentity,
    RowKey,
    SaveResult,
    SummarySpec,
} from '../core/types';

const props = withDefaults(
    defineProps<{
        rows?: readonly T[];
        rowKey: RowIdentity<T>;
        load?: GridLoad<T>;
        columns?: readonly GridColumn<T>[];
        query?: GridQuery;
        defaultQuery?: Partial<GridQuery>;
        paging?: boolean;
        pageSizes?: readonly number[];
        summaries?: readonly SummarySpec[];
        selection?: 'none' | 'single' | 'multiple';
        selectedKeys?: readonly RowKey[];
        expandedKeys?: readonly RowKey[];
        isRowSelectable?: (row: T) => boolean;
        columnState?: readonly GridColumnState[];
        columnChooser?: boolean;
        groupable?: boolean;
        allowExport?: boolean;
        editing?: GridEditing<T>;
        save?: GridSave<T>;
        virtual?: GridVirtual;
    }>(),
    { paging: true, pageSizes: () => [10, 20, 50, 100], selection: 'none', columnChooser: true },
);
const emit = defineEmits<{
    'update:query': [query: GridQuery];
    'update:rows': [rows: T[]];
    'update:selectedKeys': [keys: RowKey[]];
    'update:expandedKeys': [keys: RowKey[]];
    'update:columnState': [layout: GridColumnState[]];
    'row-click': [item: { row: T; key: RowKey }];
    'selection-change': [change: GridSelectionChange];
    'load-start': [request: GridRequest];
    loaded: [result: GridResult<T>];
    'load-error': [error: unknown];
    'edit-start': [change: GridChange<T>];
    'edit-cancel': [];
    saved: [result: Extract<SaveResult<T>, { ok: true }>];
    'save-error': [issues: readonly GridIssue<T>[]];
    'export-error': [error: unknown];
}>();
const { t } = useI18n();
const slots = useSlots();
const rootRef = ref<HTMLElement>();
const popupRef = ref<HTMLElement>();
const viewportRef = ref<HTMLElement>();
const isChooserOpen = ref(false);
// 缓存页停用时隐藏挂载到 body 的弹窗，中断在途保存但保留草稿。
const isActive = ref(true);
onDeactivated(() => {
    isActive.value = false;
});
onActivated(() => {
    isActive.value = true;
});
const columns = computed(() => props.columns ?? []);
const specs = computed(() => props.summaries ?? []);
const queryModel = useBoundValue(
    'query',
    () => props.query,
    props.defaultQuery && createQuery(props.defaultQuery),
    createQuery(),
);
const query = computed(() => createQuery(queryModel.value.value));
/** 通过查询模型提交变更，仅在模型要求同步时发送更新事件。 */
function setQuery(next: GridQuery) {
    if (queryModel.set(next)) {
        emit('update:query', next);
    }
}
const shouldPage = computed(
    () => !!props.virtual && (!!slots.detail || !!query.value.groupBy.length || !!props.editing),
);
const virtualViewport = computed(() => (shouldPage.value ? undefined : props.virtual));
const { viewportWidth, viewportInset } = useGridSize(viewportRef, isActive, virtualViewport);
const isPaging = computed(() => props.paging || shouldPage.value);
const pageSizeOptions = computed(() =>
    uniq([...props.pageSizes, query.value.pageSize])
        .filter((size) => Number.isSafeInteger(size) && size > 0)
        .sort((a, b) => a - b)
        .map(String),
);
const hasSelection = computed(() => props.selection !== 'none');
const hasActions = computed(
    () => !!(props.editing?.allowUpdate || props.editing?.allowDelete || props.editing?.allowAdd),
);
/** 计算选择、详情展开和行操作列需额外占用的总宽度，单位为像素。 */
const extraWidth = () => (hasSelection.value ? 46 : 0) + (slots.detail ? 46 : 0) + (hasActions.value ? 176 : 0);
const { allColumns, visibleColumns, widths, patchColumn, moveColumn, canMove, resetColumns, resize, startResize } =
    useGridColumns<T>(
        () => columns.value,
        () => props.columnState,
        (next) => emit('update:columnState', next),
        viewportWidth,
        extraWidth,
    );
const colSpan = computed(
    () => visibleColumns.value.length + Number(hasSelection.value) + Number(!!slots.detail) + Number(hasActions.value),
);
const {
    data,
    local,
    request,
    isLoading,
    loadFailure,
    reload: loadData,
} = useGridData<T>({
    columns: () => columns.value,
    rows: () => props.rows,
    rowKey: () => props.rowKey,
    load: () => props.load,
    summaries: () => specs.value,
    query,
    paging: isPaging,
    correctPage: (page) => setQuery({ ...query.value, page }),
    onStart: (value) => emit('load-start', value),
    onLoaded: (value) => emit('loaded', value),
    onError: (error) => emit('load-error', error),
});
/** 按当前主键配置为渲染、选择和编辑取得同一行标识，无效键会抛错。 */
const getKey = (row: T) => rowIdentity(row, props.rowKey);
/** 按调用方提供的行规则判断能否勾选，未指定规则时默认允许。 */
const canSelect = (row: T) => props.isRowSelectable?.(row) ?? true;
const {
    selected,
    expanded,
    toggleExpanded,
    toggleSelection,
    togglePage,
    clearSelection,
    retainKeys,
    isPageSelected,
    pageKeys,
    pageCount,
} = useGridSelection<T>({
    selected: () => props.selectedKeys,
    expanded: () => props.expandedKeys,
    mode: () => props.selection,
    selectable: canSelect,
    key: getKey,
    rows: () => data.value.rows,
    /** 先同步完整的选中键列表，再通知调用方本次新增和移除的行键。 */
    onSelect: (change) => {
        emit('update:selectedKeys', change.keys);
        emit('selection-change', change);
    },
    onExpand: (keys) => emit('update:expandedKeys', keys),
});
const { range, items, collapsed, toggleGroup, handleScroll, reveal, setTop } = useGridViewport<T>({
    viewport: viewportRef,
    virtual: () => virtualViewport.value,
    rows: () => data.value.rows,
    groups: () => data.value.groups,
    key: getKey,
});
const {
    changes,
    issues,
    isSaving,
    activeColumn,
    draft,
    canEdit,
    setValue,
    discard,
    startEdit: beginEdit,
    addRow: beginInsert,
    removeRow: markRemoved,
    cancelChanges,
    saveChanges: submitChanges,
    suspend,
} = useGridEditing<T>({
    rows: () => props.rows ?? data.value.rows,
    columns: () => columns.value,
    rowKey: () => props.rowKey,
    editing: () => props.editing,
    save: () => props.save,
    remote: () => !!props.load,
    message: (key) => t(`ui.grid.${key}`),
    onRows: (rows) => emit('update:rows', rows),
    onError: (errors) => emit('save-error', errors),
    onStart: (change) => emit('edit-start', change),
    onCancel: () => emit('edit-cancel'),
    /** 保存后清理已删除行的选中和展开状态，发送结果，远程模式下重新加载数据。 */
    onSaved: (result) => {
        const removed = new Set(result.removed);
        if (removed.size) {
            retainKeys((key) => !removed.has(key));
        }
        emit('saved', result);
        if (props.load) {
            void loadData();
        }
    },
});
const isBusy = computed(() => isSaving.value || isLoading.value);
const hasDraft = computed(() => !!changes.value.length);
const isSelectionDisabled = computed(() => isBusy.value || hasDraft.value);
const isBatch = computed(() => props.editing?.mode === 'batch');
const isPopup = computed(() => props.editing?.mode === 'popup' && hasDraft.value && changes.value[0].type !== 'remove');
onDeactivated(suspend);
const restoreEditorFocus = useDialogFocus(
    () => isActive.value && isPopup.value,
    () => {
        const input = popupRef.value?.querySelector<HTMLElement>(
            'input:not(:disabled, [type="hidden"]), textarea:not(:disabled), button:not(:disabled)',
        );
        input?.focus();
        return !!input?.matches(':focus');
    },
);
const isDiscardOpen = ref(false);
const isDeleteOpen = ref(false);
const deleteKey = ref<RowKey>();
const pendingAction = shallowRef<() => void>();
/** 有草稿时暂存操作并请求丢弃确认，无草稿时立即执行，保存期间忽略操作。 */
function afterDiscard(action: () => void) {
    if (isSaving.value) {
        return;
    }
    if (!hasDraft.value) {
        return action();
    }
    pendingAction.value = action;
    isDiscardOpen.value = true;
}
/** 取消删除只关闭提示；取消丢弃草稿时还要撤销待执行命令并回填搜索词。 */
function cancelConfirmation() {
    if (!isDiscardOpen.value) {
        isDeleteOpen.value = false;
        return;
    }
    isDiscardOpen.value = false;
    pendingAction.value = undefined;
    resetSearch();
}
/** 确认放弃当前草稿后再执行挂起的查询或刷新，并清除本次命令。 */
function handleDiscard() {
    isDiscardOpen.value = false;
    cancelChanges();
    pendingAction.value?.();
    pendingAction.value = undefined;
}
/** 无草稿时立即刷新并返回加载任务；有草稿时先请求丢弃确认，本次调用返回 undefined。 */
function reload() {
    if (!hasDraft.value) {
        return loadData();
    }
    afterDiscard(() => void loadData());
}
const {
    searchText,
    handleSearch,
    submitSearch,
    resetSearch,
    changeQuery,
    clearFilters,
    getFilter,
    handleFilter,
    handleSort,
    sortIndex,
    handleGroup,
} = useQueryControls(query, (next) =>
    afterDiscard(() => {
        setQuery(next);
        // 受控查询可能被拒绝，提交后以父级确认的搜索词为准。
        nextTick(resetSearch);
    }),
);
const groupOptions = computed(() => [
    { label: t('ui.grid.ungroup'), value: '' },
    ...columns.value.filter(isDataColumn).map((col) => ({ label: col.title, value: col.id })),
]);
const hiddenFilters = computed(() =>
    allColumns.value
        .filter((col) => !col.visible && usesColumn(query.value.filter, col.id))
        .map((col) => col.title)
        .join(t('ui.select.separator')),
);
const hasFilterRow = computed(() => visibleColumns.value.some((col) => col.filterable && isDataColumn(col)));
const summarySpecs = computed(() => specs.value.filter((spec) => spec.scope !== 'group'));
const groupSpecs = computed(() => specs.value.filter((spec) => spec.scope === 'group'));
/** 为分组和汇总查找列标题，列不存在时显示原始标识。 */
const getTitle = (id: string) => columns.value.find((col) => col.id === id)?.title ?? id;
/** 获取汇总运算的本地化名称，计数使用记录数文案。 */
const getOp = (spec: SummarySpec) => t(`ui.grid.${spec.op === 'count' ? 'records' : spec.op}`);
watch(
    () => JSON.stringify([query.value.search, query.value.filter]),
    () => {
        clearSelection();
        collapsed.value.clear();
    },
);
watch(
    () => JSON.stringify(query.value.groupBy),
    () => collapsed.value.clear(),
);
watch(
    () => props.rows?.map(getKey),
    (keys) => {
        if (keys && (selected.value.size || expanded.value.size)) {
            const current = new Set(keys);
            retainKeys((key) => current.has(key));
        }
    },
);
/** 忽略行内交互控件的点击，其余点击先发送行事件，非忙碌且无草稿时再尝试切换选择。 */
function handleRowClick(event: MouseEvent, row: T) {
    if (
        (event.target as Element).closest(
            'button,input,select,textarea,label,a,[contenteditable],[role="button"],[data-action]',
        )
    ) {
        return;
    }
    emit('row-click', { row, key: getKey(row) });
    if (!isSelectionDisabled.value) {
        toggleSelection(row);
    }
}
/** 按行键定位并返回是否聚焦成功；远程仅查当前页，本地有草稿时不跨页。 */
async function scrollToKey(key: RowKey) {
    if (local.value && isPaging.value) {
        const index = local.value.filtered.findIndex((row) => getKey(row) === key);
        if (index < 0) {
            return false;
        }
        const page = Math.floor(index / query.value.pageSize) + 1;
        if (page !== query.value.page) {
            if (hasDraft.value) {
                return false;
            }
            setQuery({ ...query.value, page });
            await nextTick();
        }
    }
    return reveal(key);
}

// 将草稿与行键关联，虚拟滚动只替换视图，不持有或丢弃编辑状态。
const changeIndexes = computed(() => {
    const indexes = new Map<RowKey, number>();
    changes.value.forEach((change, index) => {
        if (change.type !== 'insert') {
            indexes.set(change.key, index);
        }
    });
    return indexes;
});
const renderedRows = computed(() =>
    items.value.map((item) => ({ ...item, change: changeIndexes.value.get(item.key) ?? -1 })),
);
const inserts = computed(() =>
    changes.value.map((change, index) => ({ change, index })).filter(({ change }) => change.type === 'insert'),
);
/** 请求编辑当前页的行，忙碌时忽略；非批量模式须先处理已有草稿。 */
function startEdit(key: RowKey, columnId?: string) {
    if (isBusy.value || !data.value.rows.some((row) => getKey(row) === key)) {
        return;
    }
    /** 进入编辑时优先使用指定列，否则选取首个可编辑的可见列。 */
    const start = () => beginEdit(key, columnId ?? visibleColumns.value.find((col) => canEdit(col, false))?.id);
    if (isBatch.value) {
        start();
    } else {
        afterDiscard(start);
    }
}
/** 用可选初值发起新增，忙碌或加载失败时忽略，非批量模式先确认丢弃已有草稿。 */
function addRow(seed?: Partial<T>) {
    if (isBusy.value || loadFailure.value) {
        return;
    }
    /** 先将视口滚到顶部，再创建新增草稿，确保顶部编辑区可见。 */
    const start = () => {
        setTop(0);
        beginInsert(seed);
    };
    if (isBatch.value) {
        start();
    } else {
        afterDiscard(start);
    }
}
/** 对当前页允许删除的行请求确认，非批量模式先处理未保存的草稿。 */
function removeRow(key: RowKey) {
    if (isBusy.value || !props.editing?.allowDelete || !data.value.rows.some((row) => getKey(row) === key)) {
        return;
    }
    /** 记录待删除的行键并打开确认框，此时尚未生成删除变更。 */
    const ask = () => {
        deleteKey.value = key;
        isDeleteOpen.value = true;
    };
    if (isBatch.value) {
        ask();
    } else {
        afterDiscard(ask);
    }
}
/** 确认移除时记录删除变更，批量模式等统一保存，其他模式直接提交。 */
function handleRemove() {
    isDeleteOpen.value = false;
    if (deleteKey.value === undefined) {
        return;
    }
    markRemoved(deleteKey.value);
    if (!isBatch.value && hasDraft.value) {
        void saveChanges();
    }
}
/** 判断单元格是否显示行内编辑器，排除弹窗和删除草稿；单元格更新仅显示活动列。 */
function isEditing(index: number, column: GridColumn<T>) {
    const change = changes.value[index];
    return (
        !!change &&
        !isPopup.value &&
        change.type !== 'remove' &&
        canEdit(column, change.type === 'insert') &&
        (change.type === 'insert' || props.editing?.mode !== 'cell' || activeColumn.value === column.id)
    );
}
/** 按草稿下标和字段取首条错误信息，没有匹配项时返回 undefined。 */
function getError(index: number, column: GridColumn<T>) {
    return issues.value.find((issue) => issue.changeIndex === index && issue.field === column.field)?.message;
}
/** 为内置编辑器和自定义插槽提供当前草稿、字段值、错误及写入入口，保存时禁用输入。 */
function editorProps(index: number, column: GridColumn<T>) {
    const row = draft(index);
    return {
        column,
        draft: row,
        value: column.field === undefined ? undefined : row[column.field],
        disabled: isSaving.value,
        error: getError(index, column),
        /** 将插槽传回的值写入当前草稿列，不直接修改原始行。 */
        setValue: (value: unknown) => setValue(index, column, value),
    };
}
/** 提交草稿并返回是否成功；忙碌时不重入，校验失败时尝试定位首个错误字段。 */
async function saveChanges() {
    if (!isActive.value || isBusy.value) {
        return false;
    }
    const ok = await submitChanges();
    if (isActive.value && !ok && issues.value.length) {
        const issue = issues.value[0];
        const change = changes.value[issue.changeIndex];
        if (change && change.type !== 'insert' && !isPopup.value) {
            await reveal(change.key);
        }
        const column = allColumns.value.find((col) => col.field === issue.field);
        if (column && !column.visible && !isPopup.value) {
            patchColumn(column.id, { visible: true });
        }
        await nextTick();
        const editorRoot = isPopup.value ? popupRef.value : rootRef.value;
        editorRoot?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }
    return ok;
}
const exportScope = ref<GridExportOptions['scope']>('page');
const hasExportError = ref(false);
const canExportSelected = computed(
    () =>
        selected.value.size > 0 &&
        (!props.load || !!exportRows('selected', data.value.rows, undefined, selected.value, props.rowKey)),
);
const canExport = computed(
    () =>
        !isBusy.value &&
        !hasDraft.value &&
        !loadFailure.value &&
        data.value.total > 0 &&
        visibleColumns.value.some((col) => isDataColumn(col) && col.exportable !== false),
);
/** 只导出当前可用的数据范围，失败由调用方通过 export-error 接收。 */
function exportData(options: GridExportOptions) {
    hasExportError.value = false;
    try {
        if (!props.allowExport || !canExport.value || (options.format && options.format !== 'csv')) {
            throw new Error('Export unavailable');
        }
        const rows = exportRows(options.scope, data.value.rows, local.value?.filtered, selected.value, props.rowKey);
        if (!rows) {
            throw new Error('Incomplete export range');
        }
        const csv = gridCsv(visibleColumns.value, rows, options.columns);
        downloadText(csv, 'prism-grid.csv', 'text/csv;charset=utf-8');
        return true;
    } catch (error) {
        hasExportError.value = true;
        emit('export-error', error);
        return false;
    }
}
defineExpose({
    isSaving: readonly(isSaving),
    hasDraft,
    reload,
    clearFilters,
    clearSelection,
    resetColumns,
    startEdit,
    addRow,
    removeRow,
    saveChanges,
    cancelChanges,
    scrollToKey,
    exportData,
});
</script>

<template>
    <div ref="rootRef" class="prism-grid grid w-full min-w-0 grid-cols-1 gap-3 text-(--m-text) tabular-nums">
        <div class="flex flex-wrap items-center gap-2 empty:hidden *:min-w-0 *:max-w-full max-[600px]:gap-1.5">
            <slot name="toolbar" :query="query" :selected-keys="[...selected]" :reload="reload" />
            <a-input
                v-if="request.searchColumns.length"
                :value="searchText"
                type="search"
                class="flex-[1_1_12em] max-w-[min(100%,20em)]! max-[600px]:basis-full max-[600px]:max-w-full!"
                :aria-label="t('ui.grid.search')"
                :placeholder="t('ui.grid.search')"
                size="small"
                :disabled="isSaving"
                allow-clear
                @update:value="handleSearch"
                @press-enter="!$event.isComposing && submitSearch()"
            >
                <template #prefix><prism-icon name="search" size="sm" /></template>
            </a-input>
            <a-select
                v-if="groupable && !load"
                :value="query.groupBy[0]?.column ?? ''"
                :options="groupOptions"
                class="w-40 max-[600px]:basis-full"
                :aria-label="t('ui.grid.group')"
                :disabled="isSaving"
                size="small"
                @update:value="handleGroup"
            />
            <a-button
                v-if="query.filter || query.search || searchText"
                size="small"
                :disabled="isSaving"
                @click="clearFilters"
                >{{ t('ui.grid.clear') }}</a-button
            >
            <a-button
                v-if="selected.size"
                size="small"
                type="text"
                :disabled="isSelectionDisabled"
                @click="clearSelection"
                >{{ t('ui.grid.clearSelection') }} ({{ selected.size }})</a-button
            >
            <a-button
                v-if="editing?.allowAdd"
                :disabled="isBusy || !!loadFailure"
                type="primary"
                size="small"
                @click="addRow()"
                >{{ t('ui.grid.add') }}</a-button
            >
            <template v-if="hasDraft && !isPopup">
                <a-button size="small" type="primary" :loading="isSaving" @click="saveChanges"
                    >{{ t('ui.grid.save') }} ({{ changes.length }})</a-button
                >
                <a-button size="small" :disabled="isSaving" @click="cancelChanges">{{ t('ui.grid.cancel') }}</a-button>
            </template>
            <a-button v-if="load" size="small" :disabled="isBusy" @click="reload"
                ><template #icon><prism-icon name="refresh" size="sm" /></template>{{ t('ui.grid.refresh') }}</a-button
            >
            <a-button v-if="columnChooser" size="small" :disabled="hasDraft" @click="isChooserOpen = true"
                ><template #icon><prism-icon name="settings" size="sm" /></template>{{ t('ui.grid.columns') }}</a-button
            >
            <template v-if="allowExport">
                <a-select
                    v-model:value="exportScope"
                    size="small"
                    class="w-32 max-[600px]:basis-full"
                    :aria-label="t('ui.grid.scope')"
                    :disabled="!canExport"
                    :options="[
                        { value: 'page', label: t('ui.grid.page') },
                        { value: 'filtered', label: t('ui.grid.filtered'), disabled: !!load },
                        { value: 'selected', label: t('ui.grid.selectedRows'), disabled: !canExportSelected },
                    ]"
                />
                <a-button
                    size="small"
                    :disabled="!canExport || (exportScope === 'selected' && !canExportSelected)"
                    @click="exportData({ scope: exportScope })"
                    >{{ t('ui.grid.export') }}</a-button
                >
            </template>
        </div>
        <div v-if="shouldPage" role="status">{{ t('ui.grid.fallback') }}</div>
        <div v-if="hiddenFilters" role="status">{{ t('ui.grid.hidden', { columns: hiddenFilters }) }}</div>
        <div v-if="hasExportError" role="alert" class="text-(--m-negative)">{{ t('ui.grid.exportError') }}</div>
        <div v-if="issues.length && !isPopup" role="alert" class="text-(--m-negative)">
            {{ issues.map((issue) => issue.message).join(' · ') }}
        </div>
        <div
            ref="viewportRef"
            class="overflow-auto overscroll-x-contain rounded-(--m-radius-md) border border-(--m-line) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--m-primary)"
            :class="{ 'is-virtual': virtualViewport }"
            :style="
                virtualViewport && {
                    height: `${virtualViewport.height + viewportInset}px`,
                    '--row-height': `${virtualViewport.rowHeight}px`,
                }
            "
            tabindex="0"
            role="region"
            :aria-label="t('ui.grid.title')"
            :aria-busy="isLoading"
            @scroll.passive="handleScroll"
        >
            <table
                class="table-fixed border-separate border-spacing-0 text-start text-(length:--m-font-sm)"
                :style="{ width: `${widths.total}px` }"
                :aria-rowcount="virtualViewport ? data.rows.length + 1 : undefined"
            >
                <colgroup>
                    <col v-if="hasSelection" style="width: 46px" />
                    <col v-if="$slots.detail" style="width: 46px" />
                    <col v-for="(col, i) in visibleColumns" :key="col.id" :style="{ width: `${widths.sizes[i]}px` }" />
                    <col v-if="hasActions" style="width: 176px" />
                </colgroup>
                <thead class="sticky top-0 z-2 text-(--m-secondary)">
                    <tr>
                        <th v-if="hasSelection" scope="col">
                            <a-checkbox
                                v-if="selection === 'multiple'"
                                :aria-label="t('ui.grid.selectPage')"
                                :checked="isPageSelected"
                                :indeterminate="!!pageCount && !isPageSelected"
                                :disabled="!pageKeys.length || isSelectionDisabled"
                                @change="togglePage"
                            />
                        </th>
                        <th v-if="$slots.detail" scope="col" />
                        <th
                            v-for="(col, i) in visibleColumns"
                            :key="col.id"
                            scope="col"
                            :style="widths.styles[i]"
                            :aria-sort="
                                sortIndex(col.id) === 0
                                    ? query.sort[0].direction === 'asc'
                                        ? 'ascending'
                                        : 'descending'
                                    : undefined
                            "
                        >
                            <a-button
                                v-if="col.sortable && isDataColumn(col)"
                                size="small"
                                class="grid-trigger text-inherit"
                                type="text"
                                :title="t('ui.grid.sort')"
                                :disabled="isSaving"
                                @click="handleSort(col.id, $event)"
                            >
                                <slot name="header" :column="col">{{ col.title }}</slot>
                                <span v-if="sortIndex(col.id) >= 0" class="text-(--m-primary)"
                                    >{{ query.sort[sortIndex(col.id)].direction === 'asc' ? '↑' : '↓'
                                    }}<sup v-if="query.sort.length > 1">{{ sortIndex(col.id) + 1 }}</sup></span
                                ><span v-else>↕</span>
                            </a-button>
                            <slot v-else name="header" :column="col">{{ col.title }}</slot>
                            <span
                                v-if="col.resizable !== false"
                                class="absolute inset-y-0 right-0 w-[9px] cursor-col-resize touch-none before:absolute before:inset-x-0.5 before:inset-y-[24%] before:border-r-2 before:border-(--m-outline) hover:before:border-(--m-primary) focus-visible:before:border-(--m-primary)"
                                role="separator"
                                aria-orientation="vertical"
                                tabindex="0"
                                :aria-label="t('ui.grid.resize', { column: col.title })"
                                :aria-valuenow="col.width"
                                :aria-valuemin="col.minWidth ?? 60"
                                :aria-valuemax="col.maxWidth ?? 1200"
                                @pointerdown.prevent="startResize($event, col)"
                                @keydown.left.prevent="resize(col, -10)"
                                @keydown.right.prevent="resize(col, 10)"
                            />
                        </th>
                        <th v-if="hasActions" scope="col">{{ t('ui.grid.actions') }}</th>
                    </tr>
                    <tr v-if="hasFilterRow">
                        <th v-if="hasSelection" />
                        <th v-if="$slots.detail" />
                        <th v-for="(col, i) in visibleColumns" :key="col.id" :style="widths.styles[i]">
                            <a-input
                                v-if="col.filterable && isDataColumn(col)"
                                :value="getFilter(col.id)"
                                size="small"
                                allow-clear
                                :disabled="isSaving"
                                :placeholder="t('ui.grid.filter', { column: col.title })"
                                :aria-label="t('ui.grid.filter', { column: col.title })"
                                @update:value="handleFilter(col.id, $event)"
                            />
                        </th>
                        <th v-if="hasActions" />
                    </tr>
                </thead>
                <tbody>
                    <template v-if="!isPopup">
                        <tr
                            v-for="{ change, index } in inserts"
                            :key="change.type === 'insert' ? change.clientId : index"
                            class="grid-insert"
                        >
                            <td v-if="hasSelection" />
                            <td v-if="$slots.detail" />
                            <td v-for="(col, i) in visibleColumns" :key="col.id" :style="widths.styles[i]" data-action>
                                <slot v-if="canEdit(col, true)" name="editor" v-bind="editorProps(index, col)">
                                    <grid-editor
                                        v-bind="editorProps(index, col)"
                                        @change="setValue(index, col, $event)"
                                        @save="saveChanges"
                                        @cancel="discard(index)"
                                    />
                                </slot>
                                <template v-else-if="col.field">{{ draft(index)[col.field] }}</template>
                            </td>
                            <td>
                                <a-button size="small" :disabled="isSaving" @click="discard(index)">{{
                                    t('ui.grid.undo')
                                }}</a-button>
                            </td>
                        </tr>
                    </template>
                    <tr v-if="range.before" aria-hidden="true">
                        <td class="grid-spacer" :colspan="colSpan" :style="{ height: `${range.before}px` }" />
                    </tr>
                    <template v-for="item in renderedRows" :key="item.key">
                        <tr v-for="group in item.groups" :key="group.key" class="grid-group">
                            <td :colspan="colSpan">
                                <a-button
                                    size="small"
                                    type="text"
                                    class="grid-trigger flex-wrap text-(--m-primary)! font-semibold!"
                                    :style="{ paddingLeft: `${group.level * 1.25}em` }"
                                    :aria-expanded="!collapsed.has(group.key)"
                                    @click="toggleGroup(group.key)"
                                >
                                    <prism-icon :name="collapsed.has(group.key) ? 'right' : 'down'" size="sm" />
                                    {{ getTitle(group.column) }}: {{ group.value ?? '—' }} ·
                                    {{ t('ui.grid.count', { count: group.count }) }}
                                    <span v-if="group.continued">{{ t('ui.grid.continued') }}</span>
                                    <span v-for="spec in groupSpecs" :key="spec.id"
                                        >{{ getTitle(spec.column) }}{{ getOp(spec) }}:
                                        {{ group.summaries[spec.id] ?? '—' }}</span
                                    >
                                </a-button>
                            </td>
                        </tr>
                        <template v-if="!item.hidden">
                            <tr
                                tabindex="-1"
                                class="grid-record"
                                :class="{
                                    'is-selected': selected.has(item.key),
                                    'is-removed': changes[item.change]?.type === 'remove',
                                }"
                                :data-index="item.index"
                                :aria-rowindex="virtualViewport ? item.index + 2 : undefined"
                                @click="handleRowClick($event, item.row)"
                            >
                                <td v-if="hasSelection" data-action>
                                    <component
                                        :is="selection === 'multiple' ? ACheckbox : ARadio"
                                        :checked="selected.has(item.key)"
                                        :disabled="!canSelect(item.row) || isSelectionDisabled"
                                        :aria-label="t('ui.grid.select', { key: item.key })"
                                        @change="toggleSelection(item.row)"
                                    />
                                </td>
                                <td v-if="$slots.detail" data-action>
                                    <a-button
                                        size="small"
                                        type="text"
                                        class="grid-trigger w-full justify-center"
                                        :aria-expanded="expanded.has(item.key)"
                                        :aria-label="t('ui.grid.detail', { key: item.key })"
                                        @click="toggleExpanded(item.key)"
                                    >
                                        <prism-icon :name="expanded.has(item.key) ? 'down' : 'right'" size="sm" />
                                    </a-button>
                                </td>
                                <td
                                    v-for="(col, i) in visibleColumns"
                                    :key="col.id"
                                    :style="widths.styles[i]"
                                    @dblclick="
                                        editing?.mode === 'cell' && canEdit(col, false) && startEdit(item.key, col.id)
                                    "
                                >
                                    <div v-if="isEditing(item.change, col)" data-action>
                                        <slot name="editor" v-bind="editorProps(item.change, col)">
                                            <grid-editor
                                                v-bind="editorProps(item.change, col)"
                                                :focus="activeColumn === col.id"
                                                @change="setValue(item.change, col, $event)"
                                                @save="saveChanges"
                                                @cancel="discard(item.change)"
                                            />
                                        </slot>
                                    </div>
                                    <div v-else class="grid-value">
                                        <slot
                                            :name="col.cellSlot && $slots[col.cellSlot] ? col.cellSlot : 'cell'"
                                            v-bind="{
                                                row: item.row,
                                                key: item.key,
                                                column: col,
                                                value: columnValue(item.row, col),
                                                text: cellText(item.row, col),
                                            }"
                                            >{{ cellText(item.row, col) }}</slot
                                        >
                                    </div>
                                </td>
                                <td v-if="hasActions" data-action>
                                    <a-button
                                        v-if="item.change >= 0 && !isPopup"
                                        type="text"
                                        size="small"
                                        :disabled="isSaving"
                                        @click="discard(item.change)"
                                        >{{ t('ui.grid.undo') }}</a-button
                                    >
                                    <a-button
                                        v-else-if="editing?.allowUpdate"
                                        type="text"
                                        size="small"
                                        :disabled="isBusy"
                                        @click="startEdit(item.key)"
                                        >{{ t('ui.grid.edit') }}</a-button
                                    >
                                    <a-button
                                        v-if="editing?.allowDelete && changes[item.change]?.type !== 'remove'"
                                        size="small"
                                        type="text"
                                        danger
                                        :disabled="isBusy"
                                        @click="removeRow(item.key)"
                                        >{{ t('ui.grid.remove') }}</a-button
                                    >
                                </td>
                            </tr>
                            <tr v-if="$slots.detail && expanded.has(item.key)" class="grid-detail">
                                <td :colspan="colSpan">
                                    <slot name="detail" v-bind="{ row: item.row, key: item.key }" />
                                </td>
                            </tr>
                        </template>
                    </template>
                    <tr v-if="range.after" aria-hidden="true">
                        <td class="grid-spacer" :colspan="colSpan" :style="{ height: `${range.after}px` }" />
                    </tr>
                </tbody>
            </table>
            <div
                v-if="isLoading || loadFailure || (!data.rows.length && !inserts.length)"
                class="sticky left-0 flex min-h-[8em] flex-wrap items-center justify-center gap-2 *:min-w-0 *:max-w-full"
            >
                <slot v-if="isLoading" name="loading"
                    ><span role="status" class="inline-flex items-center gap-2"
                        ><a-spin size="small" />{{ t('ui.loading') }}</span
                    ></slot
                >
                <slot v-else-if="loadFailure" name="error" :error="loadFailure.error" :retry="reload">
                    <div role="alert" class="text-(--m-negative)">{{ t('ui.grid.loadError') }}</div>
                    <a-button size="small" @click="reload">{{ t('ui.grid.retry') }}</a-button>
                </slot>
                <slot v-else name="empty"
                    ><a-empty
                        :image="AEmpty.PRESENTED_IMAGE_SIMPLE"
                        :description="t(query.search || query.filter ? 'ui.grid.noMatches' : 'ui.empty')"
                /></slot>
            </div>
        </div>
        <div
            v-if="!isLoading && !loadFailure && (summarySpecs.length || $slots.summary)"
            class="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-(length:--m-font-sm) text-(--m-secondary) *:min-w-0 *:max-w-full max-[600px]:justify-start"
        >
            <slot name="summary" :summaries="data.summaries" :total="data.total">
                <span v-for="spec in summarySpecs" :key="spec.id"
                    >{{ t(`ui.grid.${spec.scope}`) }} · {{ getTitle(spec.column) }} {{ getOp(spec) }}
                    <strong class="text-(length:--m-font-md) text-(--m-primary)">{{
                        data.summaries[spec.id] ?? '—'
                    }}</strong></span
                >
            </slot>
        </div>
        <a-pagination
            v-if="isPaging && !loadFailure && !isLoading"
            class="flex flex-wrap items-center gap-y-2"
            :aria-label="t('ui.pagination.label')"
            :current="query.page"
            :total="data.total"
            :show-total="(total) => t('ui.pagination.total', { count: total }, total)"
            :page-size="query.pageSize"
            :show-size-changer="!!pageSizes.length"
            :page-size-options="pageSizeOptions"
            :disabled="isBusy || !data.total"
            size="small"
            @change="(page, pageSize) => changeQuery({ page: pageSize === query.pageSize ? page : 1, pageSize })"
        />
        <grid-chooser
            v-if="columnChooser"
            :open="isActive && isChooserOpen"
            :columns="allColumns"
            :can-move="canMove"
            @update:open="isChooserOpen = $event"
            @move="moveColumn"
            @patch="patchColumn"
            @reset="resetColumns"
        />
        <template v-if="editing">
            <a-modal
                v-if="editing.mode === 'popup'"
                :open="isActive && isPopup"
                :focus-trigger-after-close="false"
                :after-close="restoreEditorFocus"
                :title="t(changes[0]?.type === 'insert' ? 'ui.grid.add' : 'ui.grid.edit')"
                :width="480"
                :ok-text="t('ui.grid.save')"
                :cancel-text="t('ui.grid.cancel')"
                :confirm-loading="isSaving"
                :cancel-button-props="{ disabled: isSaving }"
                :closable="!isSaving"
                :mask-closable="!isSaving"
                :keyboard="!isSaving"
                @ok="saveChanges"
                @cancel="!isSaving && cancelChanges()"
            >
                <div v-if="isPopup" ref="popupRef">
                    <template v-for="col in allColumns" :key="col.id">
                        <component
                            :is="col.editor === 'checkbox' ? 'div' : 'label'"
                            v-if="canEdit(col, changes[0].type === 'insert')"
                            class="mb-3 grid gap-1"
                        >
                            {{ col.title }}{{ col.required ? ' *' : '' }}
                            <slot name="editor" v-bind="editorProps(0, col)"
                                ><grid-editor
                                    v-bind="editorProps(0, col)"
                                    @change="setValue(0, col, $event)"
                                    @save="saveChanges"
                                    @cancel="cancelChanges"
                            /></slot>
                        </component>
                    </template>
                    <div v-if="issues.length" role="alert" class="text-(--m-negative)">
                        {{ issues.map((issue) => issue.message).join(' · ') }}
                    </div>
                </div>
            </a-modal>
            <a-modal
                :open="isActive && (isDeleteOpen || isDiscardOpen)"
                :title="t('ui.confirmAction')"
                :width="416"
                @cancel="cancelConfirmation"
            >
                <div class="flex items-start gap-3">
                    <prism-icon name="info" size="xl" class="text-(--m-orange)" />
                    {{ isDiscardOpen ? t('ui.grid.discardMessage') : t('ui.grid.confirmRemove', { key: deleteKey }) }}
                </div>
                <template #footer>
                    <a-button autofocus @click="cancelConfirmation">{{ t('ui.cancel') }}</a-button>
                    <a-button v-if="isDiscardOpen" type="primary" danger @click="handleDiscard">
                        {{ t('ui.grid.discard') }}
                    </a-button>
                    <a-button v-else-if="isDeleteOpen" type="primary" danger @click="handleRemove">
                        {{ t('ui.grid.remove') }}
                    </a-button>
                </template>
            </a-modal>
        </template>
    </div>
</template>

<style scoped lang="scss" src="./grid.scss"></style>
