import { createSearchMatcher } from '@prism/utils';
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

/** 从指定字段或取键函数读取行键，非字符串且非有限数值时抛错。 */
export function rowIdentity<T extends object>(row: T, rowKey: RowIdentity<T>): RowKey {
    const key = typeof rowKey === 'function' ? rowKey(row) : row[rowKey];
    if (typeof key === 'string' || (typeof key === 'number' && Number.isFinite(key))) {
        return key;
    }
    throw new TypeError('Invalid grid row key');
}

/** 检查整批行的主键是否合法且唯一，遇到无效键或重复键立即抛错。 */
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

/** 读取未格式化的字段值或计算列结果，纯操作列返回 undefined。 */
export function columnValue<T extends object>(row: T, column: GridColumn<T>): unknown {
    return column.field === undefined ? column.value?.(row) : row[column.field];
}

/** 按列格式化函数生成显示文本，未配置时把 null 和 undefined 显示为空串。 */
export function cellText<T extends object>(row: T, column: GridColumn<T>): string {
    const value = columnValue(row, column);
    // 字段类型在 GridColumn 中已与 format 配对；索引读取后在此处恢复调用签名。
    const format = column.format as ((value: unknown, row: T) => string) | undefined;
    return format ? format(value, row) : String(value ?? '');
}

/** 补全分页、搜索、排序和分组参数，如 createQuery({ pageSize: 50 })；页码和每页条数必须是正安全整数。 */
export function createQuery(defaults: Partial<GridQuery> = {}): GridQuery {
    const { page = 1, pageSize = 20, search = '', sort = [], groupBy = [], filter } = defaults;
    if (![page, pageSize].every((value) => Number.isSafeInteger(value) && value > 0)) {
        throw new RangeError('Invalid grid page or pageSize');
    }
    return { page, pageSize, search, sort, groupBy, ...(filter ? { filter } : {}) };
}

/** 提交完整筛选快照并返回第一页；不传条件即可重置查询，保留页大小、排序和分组。 */
export function applyGridFilters(
    query: GridQuery,
    { search = '', filter }: Partial<Pick<GridQuery, 'search' | 'filter'>> = {},
) {
    return createQuery({ ...query, page: 1, search: search.trim(), filter });
}

/** 将 null 和 undefined 统一为 null；其他值只接受字符串、有限数字和布尔值，否则抛错。 */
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

/** 比较筛选和排序用的标量，异类值按类型名排序，升降序都将 null 排在最后。 */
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
/** 将嵌套条件编译成逐行判断函数，包含匹配忽略大小写，区间匹配要求同类型且包含两端。 */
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

/** 每次查询只解析一次字段与条件，供行过滤、排序和汇总复用。 */
function compileQuery<T extends object>(columns: readonly GridColumn<T>[], request: GridRequest) {
    const byId = new Map(columns.map((column) => [column.id, column]));
    /** 解析列标识并返回读取标量的函数，列不存在或没有取值来源时抛错。 */
    function read(id: string): Reader<T> {
        const column = byId.get(id);
        if (!column || (column.field === undefined && !column.value)) {
            throw new Error(`Invalid grid data column: ${id}`);
        }
        return (row) => scalar(columnValue(row, column));
    }
    const query = createQuery(request.query);
    const matchesSearch = query.search.trim() ? createSearchMatcher(query.search) : undefined;
    const readers = request.searchColumns.map(read);
    const filter = query.filter && compileFilter(query.filter, read);
    /** 列条件与全文检索取交集；没有搜索词时不要求存在可搜索列。 */
    const matches = (row: T) =>
        (!filter || filter(row)) && (!matchesSearch || readers.some((get) => matchesSearch(get(row))));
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
    /** 按作用范围计算汇总，计数包含空值，其余运算跳过空值，求和与平均仅接受数值。 */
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

/** 在本地筛选、排序并汇总，分别返回当前页 rows 和完整结果 filtered；传入第四个参数 false 可关闭分页。 */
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
    /** 在完整排序结果上计算组边界和汇总，只为与当前页相交的组记录页内区间。 */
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

/** 核验远程分页、行键和全局汇总，合并本地计算的页汇总；请求分组或结果不一致时抛错。 */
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
