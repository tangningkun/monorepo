import { isDataColumn } from './layout';
import { columnValue, rowIdentity } from './query';
import type { GridColumn, GridExportOptions, RowIdentity, RowKey } from './types';

function csvValue(value: unknown) {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
    }
    let text = String(value ?? '');
    // 对可能被电子表格解释为公式的文本加前缀，真实负数仍按数值输出。
    if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) {
        text = `'${text}`;
    }
    return `"${text.replaceAll('"', '""')}"`;
}

export function gridCsv<T extends object>(
    columns: readonly GridColumn<T>[],
    rows: readonly T[],
    ids?: readonly string[],
) {
    const allowed = columns.filter(
        (column) =>
            isDataColumn(column) &&
            column.exportable !== false &&
            column.visible !== false &&
            (!ids || ids.includes(column.id)),
    );
    if (!allowed.length) {
        throw new Error('No exportable columns');
    }
    const lines = [allowed.map(({ title }) => csvValue(title)).join(',')];
    for (const row of rows) {
        lines.push(allowed.map((column) => csvValue(columnValue(row, column))).join(','));
    }
    return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** 远程只持有当前页；所选集合不完整时不能悄悄导出其子集。 */
export function exportRows<T extends object>(
    scope: GridExportOptions['scope'],
    page: readonly T[],
    filtered: readonly T[] | undefined,
    selected: ReadonlySet<RowKey>,
    rowKey: RowIdentity<T>,
) {
    if (scope === 'page') {
        return page;
    }
    if (scope === 'filtered') {
        return filtered;
    }
    const rows = (filtered ?? page).filter((row) => selected.has(rowIdentity(row, rowKey)));
    return rows.length && rows.length === selected.size ? rows : undefined;
}
