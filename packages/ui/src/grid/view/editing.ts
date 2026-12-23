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

/** 管理独立于原始行的编辑草稿、错误和保存状态，作用域销毁时取消未完成的保存。 */
export function useGridEditing<T extends object>(options: EditingOptions<T>) {
    const changes = shallowRef<readonly GridChange<T>[]>([]);
    const issues = shallowRef<readonly GridIssue<T>[]>([]);
    const isSaving = ref(false);
    const activeColumn = ref<string>();
    let nextId = 0;
    let pending: AbortController | undefined;
    let disposed = false;

    /** 按操作权限判断字段能否编辑；主键字段不可更新，新增时需显式允许编辑或由表格本地保存。 */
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

    /** 在当前数据源按行键查找编辑目标，行已移除时返回 undefined。 */
    function findRow(key: RowKey) {
        const rowKey = options.rowKey();
        return options.rows().find((row) => rowIdentity(row, rowKey) === key);
    }

    /** 已销毁或保存中不接受新变更，只有批量模式允许同时保留多条草稿。 */
    function canStart() {
        return !disposed && !isSaving.value && (!changes.value.length || options.editing()?.mode === 'batch');
    }

    /** 追加或替换指定下标的变更，清除对应错误并向外发送冻结的变更快照。 */
    function stage(change: GridChange<T>, index = changes.value.length) {
        const next = changes.value.slice();
        next[index] = change;
        changes.value = next;
        issues.value = issues.value.filter((issue) => issue.changeIndex !== index);
        options.onStart(snapshotChange(change));
    }

    /** 为尚未暂存的行建立更新草稿，单元格模式只激活指定列或首个可编辑列。 */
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

    /** 用传入初值覆盖新行默认值，并分配仅用于关联保存结果的客户端标识。 */
    function addRow(seed?: Partial<T>) {
        const editing = options.editing();
        if (canStart() && editing?.allowAdd) {
            const draft = { ...editing.createRow?.(), ...seed };
            stage({ type: 'insert', clientId: `insert-${++nextId}`, draft });
        }
    }

    /** 暂存删除而非立即移除行；已有更新草稿时沿用原行快照并替换该变更。 */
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

    /** 按变更下标读取合并后的行草稿，下标无效时返回空对象。 */
    function draft(index: number): Partial<T> {
        const change = changes.value[index];
        return change ? changeDraft(change) : {};
    }

    /** 仅写入当前允许编辑的字段，清除该字段及所在行的错误，保留其他字段的提示。 */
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

    /** 清空全部变更、错误和活动列，不单独发送取消事件。 */
    function clear() {
        changes.value = [];
        issues.value = [];
        activeColumn.value = undefined;
    }

    /** 放弃单条草稿并修正后续错误下标，保存期间不允许单独撤销。 */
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

    /** 中止正在保存的请求并解除保存锁，草稿和错误由调用方决定是否保留。 */
    function abort() {
        pending?.abort();
        pending = undefined;
        isSaving.value = false;
    }

    /** 有未提交的变更时中断保存、丢弃全部草稿，并通知外层编辑已取消。 */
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

    /** 跳过空补丁并校验后保存，成功时清空草稿，失败或请求失效时返回 false。 */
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
        /** 将提交错误映射回原草稿下标，没有明细时为首条提交记录添加通用错误并通知外层。 */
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
        suspend: abort,
        saveChanges,
    };
}
