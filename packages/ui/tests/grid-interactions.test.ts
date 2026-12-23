import assert from 'node:assert/strict';
import test from 'node:test';
import { exportRows, gridCsv } from '../src/grid/core/csv';
import { gridWindow, resolveLayout } from '../src/grid/core/layout';
import { selectKeys, setColumnFilter, toggleSort, usesColumn } from '../src/grid/core/interactions';
import type { GridColumn, GridFilter } from '../src/grid/core/types';

const rows = [
    { id: 1, text: '  =1+2', qty: -2 },
    { id: 2, text: '中文,\n"test"', qty: 0 },
];
const columns: GridColumn<(typeof rows)[number]>[] = [
    { id: 'text', title: '名称', field: 'text', minWidth: 100 },
    { id: 'id', title: '编号', field: 'id', exportable: false },
    { id: 'qty', title: '数量', field: 'qty', maxWidth: 140 },
    { id: 'actions', title: '操作', cellSlot: 'actions' },
];

test('布局合并旧快照、补齐新增列、约束宽度，至少保留一列数据', () => {
    const state = resolveLayout(columns, [
        { id: 'old' },
        { id: 'qty', width: 200, fixed: 'right' },
        { id: 'text', width: 30 },
    ]);
    assert.deepEqual(
        state.map(({ id }) => id),
        ['text', 'id', 'actions', 'qty'],
    );
    assert.equal(state[0].width, 100);
    assert.equal(state[3].width, 140);
    assert.equal(
        resolveLayout(
            columns,
            columns.map(({ id }) => ({ id, visible: false })),
        )[0].visible,
        true,
    );
    assert.throws(() => resolveLayout([...columns, columns[0]], []));
    const pinned = columns.map((col) => ({ ...col, fixed: 'left' as const }));
    const unpinned = resolveLayout(pinned, [{ id: 'qty', fixed: null }]);
    const restored = resolveLayout(pinned, JSON.parse(JSON.stringify(unpinned)));
    assert.equal(restored.at(-1)?.id, 'qty');
    assert.equal(restored.at(-1)?.fixed, null);
});

test('虚拟窗口包含半行和缓冲，末尾及总数缩小时不越界', () => {
    const viewport = { height: 320, rowHeight: 40, overscan: 6 };
    assert.deepEqual(gridWindow(50000, 4001, viewport), { start: 94, end: 115, before: 3760, after: 1995400 });
    assert.equal(gridWindow(50000, 2000000, viewport).end, 50000);
    assert.deepEqual(gridWindow(4, 2000000, viewport), { start: 0, end: 4, before: 0, after: 0 });
});

test('CSV 保留负数、换行和引号，防止文本变公式，不泄露隐藏及禁止导出的列', () => {
    assert.equal(gridCsv(columns, rows), '\uFEFF"名称","数量"\r\n"\'  =1+2",-2\r\n"中文,\n""test""",0\r\n');
    assert.throws(() => gridCsv([{ ...columns[0], visible: false }], rows));
    assert.equal(exportRows('selected', rows, undefined, new Set([1, 3]), 'id'), undefined);
    assert.equal(exportRows('filtered', rows, undefined, new Set(), 'id'), undefined);
    assert.deepEqual(exportRows('selected', rows.slice(0, 1), rows, new Set([2]), 'id'), [rows[1]]);
});

test('多列排序保留优先级，列过滤不破坏 OR，取消本页选择不影响其他页', () => {
    const sort = toggleSort(toggleSort([], 'qty', false), 'id', true);
    const desc = toggleSort(sort, 'qty', true);
    assert.deepEqual(
        desc.map(({ column, direction }) => [column, direction]),
        [
            ['qty', 'desc'],
            ['id', 'asc'],
        ],
    );
    assert.deepEqual(toggleSort(desc, 'qty', true), [sort[1]]);
    const or: GridFilter = {
        op: 'or',
        items: [
            { op: 'contains', column: 'text', value: 'ABC' },
            { op: 'eq', column: 'qty', value: 0 },
        ],
    };
    const filter = setColumnFilter(or, 'text', '1');
    assert.equal(usesColumn(filter, 'qty'), true);
    assert.equal(usesColumn(filter, 'id'), false);
    assert.deepEqual(setColumnFilter(filter, 'text', ''), or);
    assert.deepEqual(selectKeys([0, '1', 1], [1, 0], false), ['1']);
});
