import { onScopeDispose, ref, shallowRef } from 'vue';
import {
    applyResult,
    changeDraft,
    changeValue,
    localResult,
    snapshotChange,
    validateChanges,
    type EditMessage,
} from '../core/changes';
import { rowIdentity } from '../core/query';
import type {
    GridChange,
    GridColumn,
    GridEditing,
    GridIssue,
    GridSave,
    RowIdentity,
    RowKey,
    SaveResult,
} from '../core/types';

interface EditingOptions<T extends object> {
    rows: () => readonly T[];
    columns: () => readonly GridColumn<T>[];
    rowKey: () => RowIdentity<T>;
    editing: () => GridEditing<T> | undefined;
    save: () => GridSave<T> | undefined;
    remote: () => boolean;
    message: EditMessage;
    onRows: (rows: T[]) => void;
    onSaved: (result: Extract<SaveResult<T>, { ok: true }>) => void;
    onError: (issues: readonly GridIssue<T>[]) => void;
    onStart: (change: GridChange<T>) => void;
    onCancel: () => void;
}

export function useGridEditing<T extends object>(options: EditingOptions<T>) {
    const changes = shallowRef<readonly GridChange<T>[]>([]);
    const issues = shallowRef<readonly GridIssue<T>[]>([]);
    const isSaving = ref(false);
    const activeColumn = ref<string>();
    let nextId = 0;
    let pending: AbortController | undefined;
    let disposed = false;

    function canEdit(column: GridColumn<T>, insert: boolean): boolean {
        const editing = options.editing();
        if (
            !(insert ? editing?.allowAdd : editing?.allowUpdate) ||
            column.field === undefined ||
            column.editable === false
        ) {
            return false;
        }
        return (
            column.field !== options.rowKey() ||
            (insert && (column.editable === true || (!options.remote() && !options.save())))
        );
    }

    function findRow(key: RowKey) {
        const rowKey = options.rowKey();
        return options.rows().find((row) => rowIdentity(row, rowKey) === key);
    }

    function canStart() {
        return !disposed && !isSaving.value && (!changes.value.length || options.editing()?.mode === 'batch');
    }

    function stage(change: GridChange<T>, index = changes.value.length) {
        const next = changes.value.slice();
        next[index] = change;
        changes.value = next;
        issues.value = issues.value.filter((issue) => issue.changeIndex !== index);
        options.onStart(snapshotChange(change));
    }

    function startEdit(key: RowKey, columnId?: string) {
        const editing = options.editing();
        if (
            !canStart() ||
            !editing?.allowUpdate ||
            changes.value.some((change) => change.type !== 'insert' && change.key === key)
        ) {
            return;
        }
        const cell = editing.mode === 'cell';
        const column = options
            .columns()
            .find((item) => (!cell || columnId === undefined || columnId === item.id) && canEdit(item, false));
        const row = findRow(key);
        if (row && column) {
            activeColumn.value = cell ? column.id : undefined;
            stage({ type: 'update', key, original: { ...row }, patch: {} });
        }
    }

    function addRow(seed?: Partial<T>) {
        const editing = options.editing();
        if (canStart() && editing?.allowAdd) {
            const draft = { ...editing.createRow?.(), ...seed };
            stage({ type: 'insert', clientId: `insert-${++nextId}`, draft });
        }
    }

    function removeRow(key: RowKey) {
        if (!canStart() || !options.editing()?.allowDelete) {
            return;
        }
        const index = changes.value.findIndex((change) => change.type !== 'insert' && change.key === key);
        const change = changes.value[index];
        if (change?.type === 'update') {
            stage({ type: 'remove', key, original: change.original }, index);
        } else if (!change) {
            const row = findRow(key);
            if (row) {
                stage({ type: 'remove', key, original: { ...row } });
            }
        }
    }

    function draft(index: number): Partial<T> {
        const change = changes.value[index];
        return change ? changeDraft(change) : {};
    }

    function setValue(index: number, column: GridColumn<T>, value: unknown) {
        const change = changes.value[index];
        if (
            disposed ||
            isSaving.value ||
            !change ||
            change.type === 'remove' ||
            column.field === undefined ||
            !canEdit(column, change.type === 'insert')
        ) {
            return;
        }
        if (activeColumn.value !== undefined && activeColumn.value !== column.id) {
            return;
        }
        const next = changes.value.slice();
        next[index] = changeValue(change, column.field, value);
        changes.value = next;
        issues.value = issues.value.filter(
            (issue) => issue.changeIndex !== index || (issue.field !== undefined && issue.field !== column.field),
        );
    }

    function clear() {
        changes.value = [];
        issues.value = [];
        activeColumn.value = undefined;
    }

    function discard(index: number) {
        if (disposed || isSaving.value || !changes.value[index]) {
            return;
        }
        changes.value = changes.value.filter((_, i) => i !== index);
        issues.value = issues.value
            .filter((issue) => issue.changeIndex !== index)
            .map((issue) => (issue.changeIndex > index ? { ...issue, changeIndex: issue.changeIndex - 1 } : issue));
        activeColumn.value = undefined;
        options.onCancel();
    }

    function abort() {
        pending?.abort();
        pending = undefined;
        isSaving.value = false;
    }

    function cancelChanges() {
        if (!disposed && changes.value.length) {
            abort();
            clear();
            options.onCancel();
        }
    }

    onScopeDispose(() => {
        disposed = true;
        abort();
    });

    async function saveChanges(): Promise<boolean> {
        if (disposed || isSaving.value) {
            return false;
        }
        // 空补丁保留编辑位置，但不提交；将服务端错误下标映射回原草稿。
        const indexes = changes.value.flatMap((change, index) =>
            change.type === 'update' && !Object.keys(change.patch).length ? [] : [index],
        );
        if (!indexes.length) {
            clear();
            return true;
        }
        const submitted = Object.freeze(indexes.map((index) => snapshotChange(changes.value[index])));
        const controller = new AbortController();
        pending = controller;
        isSaving.value = true;
        const save = options.save();
        const remote = options.remote();
        const rowKey = options.rowKey();
        function fail(errors: readonly GridIssue<T>[]) {
            issues.value = errors.length
                ? errors.map((issue) => ({ ...issue, changeIndex: indexes[issue.changeIndex] ?? indexes[0] }))
                : [{ changeIndex: indexes[0], message: options.message('failed') }];
            options.onError(issues.value);
            return false;
        }
        try {
            const errors = validateChanges(
                submitted,
                options.rows(),
                options.columns(),
                rowKey,
                !save && !remote,
                options.message,
            );
            if (errors.length || (remote && !save)) {
                return fail(errors);
            }
            const result = save ? await save(submitted, controller.signal) : localResult(submitted);
            if (pending !== controller || remote !== options.remote()) {
                return false;
            }
            if (!result.ok) {
                return fail(result.issues);
            }
            const next = remote ? undefined : applyResult(options.rows(), submitted, result, rowKey);
            clear();
            if (next) {
                options.onRows(next);
            }
            options.onSaved(result);
            return true;
        } catch {
            return pending === controller && fail([]);
        } finally {
            if (pending === controller) {
                pending = undefined;
                isSaving.value = false;
            }
        }
    }

    return {
        changes,
        issues,
        isSaving,
        activeColumn,
        startEdit,
        addRow,
        removeRow,
        discard,
        canEdit,
        draft,
        setValue,
        cancelChanges,
        saveChanges,
    };
}
