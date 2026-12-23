import type { GridFilter, RowKey, SortItem } from './types';

/** 按升序、降序、取消循环切换列排序；多列模式保留其余排序项和原优先级。 */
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

/** 递归检查筛选树是否引用指定列，供提示隐藏列上仍生效的条件。 */
export function usesColumn(filter: GridFilter | undefined, column: string): boolean {
    if (!filter) {
        return false;
    }
    return 'column' in filter ? filter.column === column : filter.items.some((item) => usesColumn(item, column));
}

/** 仅拆分最外层 AND 条件供表头编辑，保留外部传入的 OR 子树。 */
export function filterItems(filter?: GridFilter): readonly GridFilter[] {
    if (!filter) {
        return [];
    }
    return filter.op === 'and' ? filter.items : [filter];
}

/** 替换指定列的顶层包含条件；空白文本移除该条件，无剩余条件时返回 undefined。 */
export function setColumnFilter(filter: GridFilter | undefined, column: string, text: string): GridFilter | undefined {
    const items = filterItems(filter).filter((item) => item.op !== 'contains' || item.column !== column);
    if (text.trim()) {
        items.push({ column, op: 'contains', value: text.trim() });
    }
    return items.length > 1 ? { op: 'and', items } : items[0];
}

/** 批量勾选或移除指定行键，返回去重后的列表并保留其他页的选择。 */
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
