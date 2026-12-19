import type {
    GridColumn,
    GridFilter,
    GridQuery,
    GridRequest,
    GridResult,
    RowIdentity,
    RowKey,
    Scalar,
    SummarySpec,
} from './types';

export interface GridGroup {
    key: string;
    column: string;
    value: Scalar;
    level: number;
    start: number;
    end: number;
    count: number;
    continued: boolean;
    summaries: Readonly<Record<string, Scalar>>;
}

export function rowIdentity<T extends object>(row: T, rowKey: RowIdentity<T>): RowKey {
    const key = typeof rowKey === 'function' ? rowKey(row) : row[rowKey];
    if (typeof key === 'string' || (typeof key === 'number' && Number.isFinite(key))) {
        return key;
    }
    throw new TypeError('Invalid grid row key');
}

export function validateRows<T extends object>(rows: readonly T[], rowKey: RowIdentity<T>) {
    const keys = new Set<RowKey>();
    for (const row of rows) {
        const key = rowIdentity(row, rowKey);
        if (keys.has(key)) {
            throw new Error(`Duplicate grid row key: ${key}`);
        }
        keys.add(key);
    }
}

export function columnValue<T extends object>(row: T, column: GridColumn<T>): unknown {
    return column.field === undefined ? column.value?.(row) : row[column.field];
}

export function cellText<T extends object>(row: T, column: GridColumn<T>): string {
    const value = columnValue(row, column);
    // 字段类型在 GridColumn 中已与 format 配对；索引读取后在此处恢复调用签名。
    const format = column.format as ((value: unknown, row: T) => string) | undefined;
    return format ? format(value, row) : String(value ?? '');
}

export function createQuery(defaults: Partial<GridQuery> = {}): GridQuery {
    const { page = 1, pageSize = 20, search = '', sort = [], groupBy = [], filter } = defaults;
    if (![page, pageSize].every((value) => Number.isSafeInteger(value) && value > 0)) {
        throw new RangeError('Invalid grid page or pageSize');
    }
    return { page, pageSize, search, sort, groupBy, ...(filter ? { filter } : {}) };
}

function scalar(value: unknown): Scalar {
    if (value === null || value === undefined) {
        return null;
    }
    if (
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        (typeof value === 'number' && Number.isFinite(value))
    ) {
        return value;
    }
    throw new TypeError('Expected a grid scalar');
}

function compare(a: Scalar, b: Scalar, desc = false): number {
    if (a === b) {
        return 0;
    }
    if (a === null) {
        return 1;
    }
    if (b === null) {
        return -1;
    }
    const less = typeof a === typeof b ? a < b : typeof a < typeof b;
    return less !== desc ? -1 : 1;
}

type Reader<T> = (row: T) => Scalar;
function compileFilter<T>(filter: GridFilter, read: (id: string) => Reader<T>): (row: T) => boolean {
    if ('items' in filter) {
        const tests = filter.items.map((item) => compileFilter(item, read));
        return filter.op === 'and'
            ? (row) => tests.every((test) => test(row))
            : (row) => tests.some((test) => test(row));
    }
    const get = read(filter.column);
    if (filter.op === 'in') {
        const values = new Set(filter.values);
        return (row) => values.has(get(row));
    }
    return (row) => {
        const actual = get(row);
        switch (filter.op) {
            case 'isNull':
                return actual === null;
            case 'eq':
                return actual === filter.value;
            case 'ne':
                return actual !== filter.value;
            case 'contains':
                return actual !== null && String(actual).toLowerCase().includes(String(filter.value).toLowerCase());
            case 'between': {
                const [min, max] = filter.values;
                return (
                    actual !== null &&
                    typeof actual === typeof min &&
                    typeof actual === typeof max &&
                    compare(actual, min) >= 0 &&
                    compare(actual, max) <= 0
                );
            }
            default: {
                if (actual === null || typeof actual !== typeof filter.value) {
                    return false;
                }
                const order = compare(actual, filter.value);
                switch (filter.op) {
                    case 'gt':
                        return order > 0;
                    case 'gte':
                        return order >= 0;
                    case 'lt':
                        return order < 0;
                    case 'lte':
                        return order <= 0;
                    default:
                        throw new Error('Unsupported grid filter');
                }
            }
        }
    };
}

function compileQuery<T extends object>(columns: readonly GridColumn<T>[], request: GridRequest) {
    const byId = new Map(columns.map((column) => [column.id, column]));
    function read(id: string): Reader<T> {
        const column = byId.get(id);
        if (!column || (column.field === undefined && !column.value)) {
            throw new Error(`Invalid grid data column: ${id}`);
        }
        return (row) => scalar(columnValue(row, column));
    }
    const query = createQuery(request.query);
    const search = query.search.trim().toLowerCase();
    const readers = request.searchColumns.map(read);
    const filter = query.filter && compileFilter(query.filter, read);
    const matches = (row: T) =>
        (!filter || filter(row)) &&
        (!search ||
            readers.some((get) =>
                String(get(row) ?? '')
                    .toLowerCase()
                    .includes(search),
            ));
    const sort = [...query.groupBy, ...query.sort].map(({ column, direction }) => ({
        get: read(column),
        desc: direction === 'desc',
    }));
    const ids = new Set<string>();
    const specs = request.summaries.map((spec) => {
        if (!spec.id || ids.has(spec.id)) {
            throw new Error(`Invalid grid summary: ${spec.id}`);
        }
        ids.add(spec.id);
        return { ...spec, get: read(spec.column) };
    });
    function summarize(rows: readonly T[], scope: SummarySpec['scope']): Record<string, Scalar> {
        return Object.fromEntries(
            specs
                .filter((spec) => spec.scope === scope)
                .map(({ id, op, get }) => {
                    if (op === 'count') {
                        return [id, rows.length];
                    }
                    let count = 0;
                    let sum = 0;
                    let extreme: Scalar = null;
                    for (const row of rows) {
                        const value = get(row);
                        if (value === null) {
                            continue;
                        }
                        if (op === 'min' || op === 'max') {
                            if (extreme === null || compare(value, extreme, op === 'max') < 0) {
                                extreme = value;
                            }
                        } else {
                            if (typeof value !== 'number') {
                                throw new TypeError(`Expected numbers for ${id}`);
                            }
                            sum += value;
                            count++;
                        }
                    }
                    return [id, op === 'sum' ? sum : op === 'avg' ? (count ? sum / count : null) : extreme];
                }),
        );
    }
    return { matches, sort, summarize, query };
}

export function runGridQuery<T extends object>(
    rows: readonly T[],
    columns: readonly GridColumn<T>[],
    request: GridRequest,
    paging = true,
) {
    const { matches, sort, summarize, query } = compileQuery(columns, request);
    const filtered = rows.filter(matches);
    if (sort.length) {
        filtered.sort((a, b) => {
            for (const { get, desc } of sort) {
                const order = compare(get(a), get(b), desc);
                if (order) {
                    return order;
                }
            }
            return 0;
        });
    }
    const total = filtered.length;
    const page = paging ? Math.min(query.page, Math.max(1, Math.ceil(total / query.pageSize))) : 1;
    const offset = (page - 1) * query.pageSize;
    const limit = paging ? Math.min(total, offset + query.pageSize) : total;
    const visible = paging ? filtered.slice(offset, limit) : filtered;
    const groups: GridGroup[] = [];
    // 在完整排序结果上确定组边界，仅把与本页相交的路径投影成页内区间。
    function group(start: number, end: number, level: number, path: [string, Scalar][]) {
        if (level >= query.groupBy.length) {
            return;
        }
        const { column } = query.groupBy[level];
        const { get } = sort[level];
        for (let from = start; from < end && from < limit;) {
            const value = get(filtered[from]);
            let to = from + 1;
            while (to < end && get(filtered[to]) === value) {
                to++;
            }
            if (to > offset) {
                const next: [string, Scalar][] = [...path, [column, value]];
                groups.push({
                    key: JSON.stringify(next),
                    column,
                    value,
                    level,
                    count: to - from,
                    continued: from < offset,
                    start: Math.max(0, from - offset),
                    end: Math.min(to, limit) - offset,
                    summaries: summarize(filtered.slice(from, to), 'group'),
                });
                group(from, to, level + 1, next);
            }
            from = to;
        }
    }
    group(0, total, 0, []);
    return {
        rows: visible,
        filtered,
        total,
        page,
        groups,
        summaries: { ...summarize(filtered, 'filtered'), ...summarize(visible, 'page') },
    };
}

export function validateGridResult<T extends object>(
    result: GridResult<T>,
    request: GridRequest,
    rowKey: RowIdentity<T>,
    columns: readonly GridColumn<T>[],
) {
    const { summarize, query } = compileQuery(columns, request);
    if (query.groupBy.length || request.summaries.some(({ scope }) => scope === 'group')) {
        throw new Error('Remote grouping is not supported');
    }
    const { total, rows, summaries } = result;
    const expected = Math.max(0, Math.min(query.pageSize, total - (query.page - 1) * query.pageSize));
    if (!Number.isSafeInteger(total) || total < 0 || !Array.isArray(rows) || expected !== rows.length) {
        throw new Error('Inconsistent grid result');
    }
    validateRows(rows, rowKey);
    const global = request.summaries
        .filter(({ scope }) => scope === 'filtered')
        .map(({ id, op }) => {
            const value = summaries?.[id];
            if (
                value === undefined ||
                (op === 'count' && value !== total) ||
                ((op === 'sum' || (op === 'avg' && value !== null)) && typeof value !== 'number')
            ) {
                throw new Error(`Invalid remote summary: ${id}`);
            }
            return [id, scalar(value)];
        });
    return { ...Object.fromEntries(global), ...summarize(rows, 'page') } as Record<string, Scalar>;
}
