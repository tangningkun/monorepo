<script setup lang="ts" generic="T extends object">
import { computed, nextTick, ref, shallowRef, useSlots, watch } from 'vue';
import { useI18n } from '../../i18n';
import { useBoundValue } from '../../foundation/model';
import SysUiIcon from '../../sys-ui-icon.vue';
import SysUiButton from '../../controls/sys-ui-button.vue';
import SysUiInput from '../../controls/sys-ui-input.vue';
import SysUiSelect from '../../controls/sys-ui-select.vue';
import SysUiEmpty from '../../controls/sys-ui-empty.vue';
import SysUiLoading from '../../controls/sys-ui-loading.vue';
import SysUiPagination from '../../controls/sys-ui-pagination.vue';
import SysUiDialog from '../../controls/sys-ui-dialog.vue';
import SysUiConfirmDialog from '../../controls/sys-ui-confirm-dialog.vue';
import GridChooser from './grid-chooser.vue';
import GridEditor from './grid-editor.vue';
import { useGridColumns } from './columns';
import { useGridData } from './data';
import { useGridSelection } from './selection';
import { useGridEditing } from './editing';
import { useQueryControls } from './query-controls';
import { useGridViewport } from './viewport';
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
    { paging: true, selection: 'none', columnChooser: true },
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
const viewportRef = ref<HTMLElement>();
const isChooserOpen = ref(false);
const columns = computed(() => props.columns ?? []);
const specs = computed(() => props.summaries ?? []);
const queryModel = useBoundValue(
    'query',
    () => props.query,
    props.defaultQuery && createQuery(props.defaultQuery),
    createQuery(),
);
const query = computed(() => createQuery(queryModel.value.value));
function setQuery(next: GridQuery) {
    if (queryModel.set(next)) {
        emit('update:query', next);
    }
}
const shouldPage = computed(
    () => !!props.virtual && (!!slots.detail || !!query.value.groupBy.length || !!props.editing),
);
const virtualViewport = computed(() => (shouldPage.value ? undefined : props.virtual));
const isPaging = computed(() => props.paging || shouldPage.value);
const hasSelection = computed(() => props.selection !== 'none');
const hasActions = computed(
    () => !!(props.editing?.allowUpdate || props.editing?.allowDelete || props.editing?.allowAdd),
);
const extraWidth = () => (hasSelection.value ? 46 : 0) + (slots.detail ? 46 : 0) + (hasActions.value ? 176 : 0);
const { allColumns, visibleColumns, widths, patchColumn, moveColumn, canMove, resetColumns, resize, startResize } =
    useGridColumns<T>(
        () => columns.value,
        () => props.columnState,
        (next) => emit('update:columnState', next),
        viewportRef,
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
const getKey = (row: T) => rowIdentity(row, props.rowKey);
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
const isDiscardOpen = ref(false);
const isDeleteOpen = ref(false);
const deleteKey = ref<RowKey>();
const pendingAction = shallowRef<() => void>();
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
// 仅用户主动关闭时放弃草稿；缓存页停用导致的弹窗隐藏不算取消。
function handlePopupClose() {
    if (isSaving.value) {
        return false;
    }
    cancelChanges();
    return true;
}
function handleKeepDraft() {
    pendingAction.value = undefined;
    resetSearch();
}
function handleDiscard() {
    cancelChanges();
    pendingAction.value?.();
    pendingAction.value = undefined;
}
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
const getTitle = (id: string) => columns.value.find((col) => col.id === id)?.title ?? id;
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
async function handleSelectionChange(event: Event, row?: T) {
    const input = event.target as HTMLInputElement;
    if (row) {
        toggleSelection(row);
    } else {
        togglePage();
    }
    // 原生控件先于 change 更新，父级不回传时 Vue 不会重新渲染它。
    await nextTick();
    input.checked = row ? selected.value.has(getKey(row)) : isPageSelected.value;
    input.indeterminate = !row && !!pageCount.value && !isPageSelected.value;
}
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
function startEdit(key: RowKey, columnId?: string) {
    if (isBusy.value || !data.value.rows.some((row) => getKey(row) === key)) {
        return;
    }
    const start = () => beginEdit(key, columnId ?? visibleColumns.value.find((col) => canEdit(col, false))?.id);
    if (isBatch.value) {
        start();
    } else {
        afterDiscard(start);
    }
}
function addRow(seed?: Partial<T>) {
    if (isBusy.value || loadFailure.value) {
        return;
    }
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
function removeRow(key: RowKey) {
    if (isBusy.value || !props.editing?.allowDelete || !data.value.rows.some((row) => getKey(row) === key)) {
        return;
    }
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
function handleRemove() {
    if (deleteKey.value === undefined) {
        return;
    }
    markRemoved(deleteKey.value);
    if (!isBatch.value && hasDraft.value) {
        void saveChanges();
    }
}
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
function getError(index: number, column: GridColumn<T>) {
    return issues.value.find((issue) => issue.changeIndex === index && issue.field === column.field)?.message;
}
function editorProps(index: number, column: GridColumn<T>) {
    const row = draft(index);
    return {
        column,
        draft: row,
        value: column.field === undefined ? undefined : row[column.field],
        disabled: isSaving.value,
        error: getError(index, column),
        setValue: (value: unknown) => setValue(index, column, value),
    };
}
async function saveChanges() {
    if (isBusy.value) {
        return false;
    }
    const ok = await submitChanges();
    if (!ok && issues.value.length) {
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
        rootRef.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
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
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        try {
            const link = document.createElement('a');
            link.href = url;
            link.download = 'prism-grid.csv';
            link.click();
        } finally {
            setTimeout(() => URL.revokeObjectURL(url), 0);
        }
        return true;
    } catch (error) {
        hasExportError.value = true;
        emit('export-error', error);
        return false;
    }
}
defineExpose({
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
    <div ref="rootRef" class="sys-ui-grid">
        <div class="grid-tools">
            <slot name="toolbar" :query="query" :selected-keys="[...selected]" :reload="reload" />
            <sys-ui-input
                v-if="request.searchColumns.length"
                :model-value="searchText"
                type="search"
                :aria-label="t('ui.grid.search')"
                :placeholder="t('ui.grid.search')"
                size="sm"
                :disabled="isSaving"
                clearable
                @update:model-value="handleSearch"
                @enter="submitSearch"
            >
                <template #prefix><sys-ui-icon name="search" size="sm" /></template>
            </sys-ui-input>
            <sys-ui-select
                v-if="groupable && !load"
                :model-value="query.groupBy[0]?.column ?? ''"
                :options="groupOptions"
                :aria-label="t('ui.grid.group')"
                :disabled="isSaving"
                size="sm"
                @update:model-value="handleGroup"
            />
            <sys-ui-button v-if="query.filter || query.search" size="sm" :disabled="isSaving" @click="clearFilters">{{
                t('ui.grid.clear')
            }}</sys-ui-button>
            <sys-ui-button
                v-if="selected.size"
                size="sm"
                variant="text"
                :disabled="isSelectionDisabled"
                @click="clearSelection"
                >{{ t('ui.grid.clearSelection') }} ({{ selected.size }})</sys-ui-button
            >
            <sys-ui-button
                v-if="editing?.allowAdd"
                :disabled="isBusy || !!loadFailure"
                variant="primary"
                size="sm"
                @click="addRow()"
                >{{ t('ui.grid.add') }}</sys-ui-button
            >
            <template v-if="hasDraft && !isPopup">
                <sys-ui-button size="sm" variant="primary" :loading="isSaving" @click="saveChanges"
                    >{{ t('ui.grid.save') }} ({{ changes.length }})</sys-ui-button
                >
                <sys-ui-button size="sm" :disabled="isSaving" @click="cancelChanges">{{
                    t('ui.grid.cancel')
                }}</sys-ui-button>
            </template>
            <sys-ui-button v-if="load" size="sm" :disabled="isBusy" @click="reload"
                ><template #icon><sys-ui-icon name="refresh" size="sm" /></template
                >{{ t('ui.grid.refresh') }}</sys-ui-button
            >
            <sys-ui-button v-if="columnChooser" size="sm" :disabled="hasDraft" @click="isChooserOpen = true"
                ><template #icon><sys-ui-icon name="settings" size="sm" /></template
                >{{ t('ui.grid.columns') }}</sys-ui-button
            >
            <template v-if="allowExport">
                <select v-model="exportScope" :aria-label="t('ui.grid.scope')" :disabled="!canExport">
                    <option value="page">{{ t('ui.grid.page') }}</option>
                    <option value="filtered" :disabled="!!load">{{ t('ui.grid.filtered') }}</option>
                    <option value="selected" :disabled="!canExportSelected">{{ t('ui.grid.selectedRows') }}</option>
                </select>
                <sys-ui-button
                    size="sm"
                    :disabled="!canExport || (exportScope === 'selected' && !canExportSelected)"
                    @click="exportData({ scope: exportScope })"
                    >{{ t('ui.grid.export') }}</sys-ui-button
                >
            </template>
        </div>
        <div v-if="shouldPage" role="status">{{ t('ui.grid.fallback') }}</div>
        <div v-if="hiddenFilters" role="status">{{ t('ui.grid.hidden', { columns: hiddenFilters }) }}</div>
        <div v-if="hasExportError" role="alert">{{ t('ui.grid.exportError') }}</div>
        <div v-if="issues.length && !isPopup" role="alert">{{ issues.map((issue) => issue.message).join(' · ') }}</div>
        <div
            ref="viewportRef"
            class="grid-viewport"
            :class="{ 'is-virtual': virtualViewport }"
            :style="
                virtualViewport && {
                    height: `${virtualViewport.height}px`,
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
                :style="{ width: `${widths.total}px` }"
                :aria-rowcount="virtualViewport ? data.rows.length + 1 : undefined"
            >
                <colgroup>
                    <col v-if="hasSelection" style="width: 46px" />
                    <col v-if="$slots.detail" style="width: 46px" />
                    <col v-for="(col, i) in visibleColumns" :key="col.id" :style="{ width: `${widths.sizes[i]}px` }" />
                    <col v-if="hasActions" style="width: 176px" />
                </colgroup>
                <thead>
                    <tr>
                        <th v-if="hasSelection" scope="col">
                            <input
                                v-if="selection === 'multiple'"
                                type="checkbox"
                                :aria-label="t('ui.grid.selectPage')"
                                :checked="isPageSelected"
                                :indeterminate="!!pageCount && !isPageSelected"
                                :disabled="!pageKeys.length || isSelectionDisabled"
                                @change="handleSelectionChange($event)"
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
                            <button
                                v-if="col.sortable && isDataColumn(col)"
                                class="grid-sort"
                                type="button"
                                :title="t('ui.grid.sort')"
                                :disabled="isSaving"
                                @click="handleSort(col.id, $event)"
                            >
                                <slot name="header" :column="col">{{ col.title }}</slot>
                                <span v-if="sortIndex(col.id) >= 0" class="sort-order"
                                    >{{ query.sort[sortIndex(col.id)].direction === 'asc' ? '↑' : '↓'
                                    }}<sup v-if="query.sort.length > 1">{{ sortIndex(col.id) + 1 }}</sup></span
                                ><span v-else>↕</span>
                            </button>
                            <slot v-else name="header" :column="col">{{ col.title }}</slot>
                            <span
                                v-if="col.resizable !== false"
                                class="grid-resize"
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
                            <sys-ui-input
                                v-if="col.filterable && isDataColumn(col)"
                                :model-value="getFilter(col.id)"
                                size="sm"
                                clearable
                                :disabled="isSaving"
                                :placeholder="t('ui.grid.filter', { column: col.title })"
                                :aria-label="t('ui.grid.filter', { column: col.title })"
                                @update:model-value="handleFilter(col.id, $event)"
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
                                <sys-ui-button size="sm" :disabled="isSaving" @click="discard(index)">{{
                                    t('ui.grid.undo')
                                }}</sys-ui-button>
                            </td>
                        </tr>
                    </template>
                    <tr v-if="range.before" aria-hidden="true">
                        <td class="grid-spacer" :colspan="colSpan" :style="{ height: `${range.before}px` }" />
                    </tr>
                    <template v-for="item in renderedRows" :key="item.key">
                        <tr v-for="group in item.groups" :key="group.key" class="grid-group">
                            <td :colspan="colSpan">
                                <button
                                    type="button"
                                    :style="{ paddingLeft: `${group.level * 1.25}em` }"
                                    :aria-expanded="!collapsed.has(group.key)"
                                    @click="toggleGroup(group.key)"
                                >
                                    <sys-ui-icon :name="collapsed.has(group.key) ? 'right' : 'down'" size="sm" />
                                    {{ getTitle(group.column) }}: {{ group.value ?? '—' }} ·
                                    {{ t('ui.grid.count', { count: group.count }) }}
                                    <span v-if="group.continued">{{ t('ui.grid.continued') }}</span>
                                    <span v-for="spec in groupSpecs" :key="spec.id"
                                        >{{ getTitle(spec.column) }}{{ getOp(spec) }}:
                                        {{ group.summaries[spec.id] ?? '—' }}</span
                                    >
                                </button>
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
                                    <input
                                        :type="selection === 'multiple' ? 'checkbox' : 'radio'"
                                        :checked="selected.has(item.key)"
                                        :disabled="!canSelect(item.row) || isSelectionDisabled"
                                        :aria-label="t('ui.grid.select', { key: item.key })"
                                        @change="handleSelectionChange($event, item.row)"
                                    />
                                </td>
                                <td v-if="$slots.detail" data-action>
                                    <button
                                        type="button"
                                        class="grid-expand"
                                        :aria-expanded="expanded.has(item.key)"
                                        :aria-label="t('ui.grid.detail', { key: item.key })"
                                        @click="toggleExpanded(item.key)"
                                    >
                                        <sys-ui-icon :name="expanded.has(item.key) ? 'down' : 'right'" size="sm" />
                                    </button>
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
                                    <sys-ui-button
                                        v-if="item.change >= 0"
                                        variant="text"
                                        size="sm"
                                        :disabled="isSaving"
                                        @click="discard(item.change)"
                                        >{{ t('ui.grid.undo') }}</sys-ui-button
                                    >
                                    <sys-ui-button
                                        v-else-if="editing?.allowUpdate"
                                        variant="text"
                                        size="sm"
                                        :disabled="isBusy"
                                        @click="startEdit(item.key)"
                                        >{{ t('ui.grid.edit') }}</sys-ui-button
                                    >
                                    <sys-ui-button
                                        v-if="editing?.allowDelete && changes[item.change]?.type !== 'remove'"
                                        size="sm"
                                        variant="text"
                                        class="grid-delete"
                                        :disabled="isBusy"
                                        @click="removeRow(item.key)"
                                        >{{ t('ui.grid.remove') }}</sys-ui-button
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
            <div v-if="isLoading || loadFailure || (!data.rows.length && !inserts.length)" class="grid-state">
                <slot v-if="isLoading" name="loading"><sys-ui-loading /></slot>
                <slot v-else-if="loadFailure" name="error" :error="loadFailure.error" :retry="reload">
                    <div role="alert">{{ t('ui.grid.loadError') }}</div>
                    <sys-ui-button size="sm" @click="reload">{{ t('ui.grid.retry') }}</sys-ui-button>
                </slot>
                <slot v-else name="empty"
                    ><sys-ui-empty
                        compact
                        :description="t(query.search || query.filter ? 'ui.grid.noMatches' : 'ui.empty')"
                /></slot>
            </div>
        </div>
        <div v-if="!isLoading && !loadFailure && (summarySpecs.length || $slots.summary)" class="grid-summary">
            <slot name="summary" :summaries="data.summaries" :total="data.total">
                <span v-for="spec in summarySpecs" :key="spec.id"
                    >{{ t(`ui.grid.${spec.scope}`) }} · {{ getTitle(spec.column) }} {{ getOp(spec) }}
                    <strong>{{ data.summaries[spec.id] ?? '—' }}</strong></span
                >
            </slot>
        </div>
        <sys-ui-pagination
            v-if="isPaging && !loadFailure && !isLoading"
            :page="query.page"
            :total="data.total"
            :page-size="query.pageSize"
            :page-sizes="pageSizes"
            :disabled="isBusy"
            size="sm"
            @change="changeQuery"
        />
        <grid-chooser
            v-if="columnChooser"
            v-model:open="isChooserOpen"
            :columns="allColumns"
            :can-move="canMove"
            @move="moveColumn"
            @patch="patchColumn"
            @reset="resetColumns"
        />
        <template v-if="editing">
            <sys-ui-dialog
                v-if="editing.mode === 'popup'"
                :open="isPopup"
                :title="t(changes[0]?.type === 'insert' ? 'ui.grid.add' : 'ui.grid.edit')"
                :before-close="handlePopupClose"
            >
                <template v-if="isPopup">
                    <template v-for="col in allColumns" :key="col.id">
                        <label v-if="canEdit(col, changes[0].type === 'insert')" class="grid-form-field">
                            {{ col.title }}{{ col.required ? ' *' : '' }}
                            <slot name="editor" v-bind="editorProps(0, col)"
                                ><grid-editor
                                    v-bind="editorProps(0, col)"
                                    @change="setValue(0, col, $event)"
                                    @save="saveChanges"
                                    @cancel="cancelChanges"
                            /></slot>
                        </label>
                    </template>
                    <div v-if="issues.length" role="alert">{{ issues.map((issue) => issue.message).join(' · ') }}</div>
                </template>
                <template #footer
                    ><sys-ui-button :disabled="isSaving" @click="cancelChanges">{{ t('ui.grid.cancel') }}</sys-ui-button
                    ><sys-ui-button variant="primary" :loading="isSaving" @click="saveChanges">{{
                        t('ui.grid.save')
                    }}</sys-ui-button></template
                >
            </sys-ui-dialog>
            <sys-ui-confirm-dialog
                v-model:open="isDeleteOpen"
                :message="t('ui.grid.confirmRemove', { key: deleteKey })"
                :confirm-text="t('ui.grid.remove')"
                @confirm="handleRemove"
            />
            <sys-ui-confirm-dialog
                v-model:open="isDiscardOpen"
                :message="t('ui.grid.discardMessage')"
                :confirm-text="t('ui.grid.discard')"
                @confirm="handleDiscard"
                @cancel="handleKeepDraft"
            />
        </template>
    </div>
</template>

<style scoped lang="scss" src="./grid.scss"></style>
