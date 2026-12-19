import type { GridFilter, RowKey, SortItem } from './types';

export function toggleSort(items: readonly SortItem[], column: string, multiple: boolean): SortItem[] {
    const current = items.find((item) => item.column === column);
    const next = multiple ? [...items] : [];
    if (current?.direction === 'desc') {
        return next.filter((item) => item.column !== column);
    }
    const index = current && multiple ? next.indexOf(current) : next.length;
    next[index] = { column, direction: current ? 'desc' : 'asc' };
    return next;
}

export function usesColumn(filter: GridFilter | undefined, column: string): boolean {
    if (!filter) {
        return false;
    }
    return 'column' in filter ? filter.column === column : filter.items.some((item) => usesColumn(item, column));
}

// 表头只维护最外层 AND 下的 contains 条件，不能改写外部传入的 OR 子树。
export function filterItems(filter?: GridFilter): readonly GridFilter[] {
    if (!filter) {
        return [];
    }
    return filter.op === 'and' ? filter.items : [filter];
}

export function setColumnFilter(filter: GridFilter | undefined, column: string, text: string): GridFilter | undefined {
    const items = filterItems(filter).filter((item) => item.op !== 'contains' || item.column !== column);
    if (text.trim()) {
        items.push({ column, op: 'contains', value: text.trim() });
    }
    return items.length > 1 ? { op: 'and', items } : items[0];
}

export function selectKeys(current: readonly RowKey[], keys: readonly RowKey[], checked: boolean) {
    const next = new Set(current);
    for (const key of keys) {
        if (checked) {
            next.add(key);
        } else {
            next.delete(key);
        }
    }
    return [...next];
}
