import type { ColumnBase, GridColumn, GridColumnState, GridVirtual } from './types';

/** 判断列能否从字段或取值函数读取数据，排除仅用于操作的列。 */
export function isDataColumn<T extends object>(column: GridColumn<T>) {
    return column.field !== undefined || !!column.value;
}

/** 将列宽限制在允许的像素范围内，宽度非正、非有限或上下限颠倒时抛错。 */
export function clampWidth(column: ColumnBase, width = column.width ?? 156) {
    const min = column.minWidth ?? 60;
    const max = column.maxWidth ?? Math.max(1200, min);
    if (![width, min, max].every((v) => Number.isFinite(v) && v > 0) || min > max) {
        throw new RangeError(`Invalid grid width: ${column.id}`);
    }
    return Math.min(max, Math.max(min, width));
}

/** 允许保存的布局落后于业务列版本。已删除列不再参与排序，新增列采用声明值。 */
export function resolveLayout<T extends object>(columns: readonly GridColumn<T>[], state: readonly GridColumnState[]) {
    const byId = new Map(columns.map((column) => [column.id, column]));
    if (byId.size !== columns.length || columns.some(({ id }) => !id?.trim())) {
        throw new Error('Grid column IDs must be unique and nonempty');
    }
    const ordered: GridColumnState[] = [];
    for (const item of [...state, ...columns]) {
        const column = byId.get(item.id);
        if (!column) {
            continue;
        }
        byId.delete(item.id);
        const fixed = item.fixed === undefined ? column.fixed : item.fixed;
        ordered.push({
            id: column.id,
            visible: item.visible ?? column.visible ?? true,
            width: clampWidth(column, item.width),
            fixed: fixed ?? null,
        });
    }
    const dataIds = new Set(columns.filter(isDataColumn).map(({ id }) => id));
    if (!dataIds.size) {
        throw new Error('A grid needs at least one data column');
    }
    if (!ordered.some((item) => item.visible && dataIds.has(item.id))) {
        ordered.find((item) => dataIds.has(item.id))!.visible = true;
    }
    /** 按左固定、非固定、右固定分区排序，同一区域保留原列序。 */
    const rank = (item: GridColumnState) => (item.fixed === 'left' ? -1 : item.fixed === 'right' ? 1 : 0);
    return ordered.sort((a, b) => rank(a) - rank(b));
}

/** 按滚动像素计算渲染区间 `[start, end)` 和上下占位高度；虚拟窗口参数非法时抛错，未启用时覆盖全部行。 */
export function gridWindow(count: number, scroll: number, virtual?: GridVirtual) {
    if (!virtual) {
        return { start: 0, end: count, before: 0, after: 0 };
    }
    const { height, rowHeight, overscan = 4 } = virtual;
    if (
        ![height, rowHeight].every((v) => Number.isFinite(v) && v > 0) ||
        !Number.isSafeInteger(overscan) ||
        overscan < 0
    ) {
        throw new RangeError('Invalid grid viewport');
    }
    const top = Math.max(0, Math.min(scroll, count * rowHeight - height));
    const start = Math.max(0, Math.floor(top / rowHeight) - overscan);
    const end = Math.min(count, Math.ceil((top + height) / rowHeight) + overscan);
    return { start, end, before: start * rowHeight, after: (count - end) * rowHeight };
}
