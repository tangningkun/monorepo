import { rowIdentity, validateRows } from './query';
import type { FieldName, GridChange, GridColumn, GridIssue, RowIdentity, RowKey, SaveResult } from './types';

type Saved<T> = Extract<SaveResult<T>, { ok: true }>;
export type EditMessage = (key: 'required' | 'invalid' | 'failed') => string;

/** 还原变更对应的行草稿：更新时合并原行和补丁，删除时返回原行的浅副本。 */
export function changeDraft<T extends object>(change: GridChange<T>): Partial<T> {
    if (change.type === 'insert') {
        return { ...change.draft };
    }
    return change.type === 'update' ? { ...change.original, ...change.patch } : { ...change.original };
}

/** 将字段值写入新的变更对象，恢复原值时移除该字段补丁，待删除的行保持不变。 */
export function changeValue<T extends object>(
    change: GridChange<T>,
    field: FieldName<T>,
    value: unknown,
): GridChange<T> {
    if (change.type === 'remove') {
        return change;
    }
    if (change.type === 'insert') {
        return { ...change, draft: { ...change.draft, [field]: value } };
    }
    const patch = { ...change.patch, [field]: value };
    if (Object.is(change.original[field], value)) {
        delete patch[field];
    }
    return { ...change, patch };
}

/** 为事件和保存请求浅复制并冻结变更及其原行、草稿或补丁，嵌套字段仍共享引用。 */
export function snapshotChange<T extends object>(change: GridChange<T>): GridChange<T> {
    if (change.type === 'insert') {
        return Object.freeze({ ...change, draft: Object.freeze({ ...change.draft }) });
    }
    const original = Object.freeze({ ...change.original });
    return change.type === 'update'
        ? Object.freeze({ ...change, original, patch: Object.freeze({ ...change.patch }) })
        : Object.freeze({ ...change, original });
}

/** 为冲突检查建立主键到行的索引，遇到重复或无效主键时抛错。 */
function indexRows<T extends object>(rows: readonly T[], rowKey: RowIdentity<T>) {
    const indexed = new Map<RowKey, T>();
    for (const row of rows) {
        indexed.set(rowIdentity(row, rowKey), row);
    }
    if (indexed.size !== rows.length) {
        throw new Error('Duplicate grid row key');
    }
    return indexed;
}

/** 通过自有字段的数量和值浅比较原始快照，行已不存在时视为冲突。 */
function matchesOriginal<T extends object>(row: T | undefined, original: Readonly<T>) {
    if (!row) {
        return false;
    }
    const fields = Object.keys(original) as FieldName<T>[];
    return (
        fields.length === Object.keys(row).length &&
        fields.every((field) => Object.hasOwn(row, field) && Object.is(row[field], original[field]))
    );
}

/** 保存前按变更下标收集行冲突、字段和主键错误；新增行由外部生成主键时跳过其键校验。 */
export function validateChanges<T extends object>(
    changes: readonly GridChange<T>[],
    rows: readonly T[],
    columns: readonly GridColumn<T>[],
    rowKey: RowIdentity<T>,
    generateLocally: boolean,
    message: EditMessage,
): GridIssue<T>[] {
    const issues: GridIssue<T>[] = [];
    const current = indexRows(rows, rowKey);
    const keys = new Set(current.keys());
    for (const change of changes) {
        if (change.type === 'remove') {
            keys.delete(change.key);
        }
    }
    changes.forEach((change, changeIndex) => {
        if (change.type !== 'insert' && !matchesOriginal(current.get(change.key), change.original)) {
            issues.push({ changeIndex, message: message('invalid') });
            return;
        }
        if (change.type === 'remove') {
            return;
        }
        const draft = changeDraft(change);
        for (const column of columns) {
            const field = column.field;
            if (field === undefined) {
                continue;
            }
            const value = draft[field];
            const empty = value === null || value === undefined || (typeof value === 'string' && !value.trim());
            let error: string | undefined;
            if (column.required && empty) {
                error = message('required');
            } else if (column.editor === 'number' && !empty && !Number.isFinite(value)) {
                error = message('invalid');
            } else {
                error = column.validate?.(value, draft);
            }
            if (error) {
                issues.push({ changeIndex, field, message: error });
            }
        }
        if (change.type === 'insert' && !generateLocally) {
            return;
        }
        // 函数主键可能依赖多个字段，必须使用完整草稿重新计算。
        let key: RowKey | undefined;
        try {
            key = rowIdentity(draft as T, rowKey);
        } catch {
            key = undefined;
        }
        if (key === undefined || (change.type === 'update' ? key !== change.key : keys.has(key))) {
            const field = typeof rowKey === 'function' ? undefined : rowKey;
            issues.push({ changeIndex, field, message: message('invalid') });
        } else {
            keys.add(key);
        }
    });
    return issues;
}

/** 本地保存适配器可用此方法将已校验的草稿转换为成功结果；新增草稿须已包含主键和完整字段。 */
export function localResult<T extends object>(changes: readonly GridChange<T>[]): Saved<T> {
    const inserted: { clientId: string; row: T }[] = [];
    const updated: T[] = [];
    const removed: RowKey[] = [];
    for (const change of changes) {
        if (change.type === 'insert') {
            inserted.push({ clientId: change.clientId, row: { ...change.draft } as T });
        } else if (change.type === 'update') {
            updated.push({ ...change.original, ...change.patch });
        } else {
            removed.push(change.key);
        }
    }
    return { ok: true, inserted, updated, removed };
}

/** 核对保存结果和原行快照后合并为新列表，新增行放在末尾；结果缺失或主键冲突时抛错。 */
export function applyResult<T extends object>(
    rows: readonly T[],
    changes: readonly GridChange<T>[],
    result: Saved<T>,
    rowKey: RowIdentity<T>,
): T[] {
    const inserted = new Map(result.inserted.map((item) => [item.clientId, item.row]));
    const updated = indexRows(result.updated, rowKey);
    const removed = new Set(result.removed);
    const current = indexRows(rows, rowKey);
    if (changes.length !== result.inserted.length + result.updated.length + result.removed.length) {
        throw new Error('Incomplete grid save result');
    }
    for (const change of changes) {
        if (change.type === 'insert') {
            if (!inserted.has(change.clientId)) {
                throw new Error('Missing inserted grid row');
            }
        } else if (
            !matchesOriginal(current.get(change.key), change.original) ||
            !(change.type === 'update' ? updated : removed).has(change.key)
        ) {
            throw new Error('Conflicting grid row');
        }
    }
    const next: T[] = [];
    for (const [key, row] of current) {
        if (!removed.has(key)) {
            next.push(updated.get(key) ?? row);
        }
    }
    next.push(...inserted.values());
    validateRows(next, rowKey);
    return next;
}
