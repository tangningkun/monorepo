import assert from 'node:assert/strict';
import test from 'node:test';
import { createQuery, runGridQuery, validateGridResult, validateRows } from '../grid/core/query';
import type { GridColumn, GridQuery, GridRequest } from '../grid/core/types';

interface Item {
    id: number | string;
    name: string;
    qty: number | null;
    active: boolean;
}
const rows: Item[] = [
    { id: 1, name: 'A', qty: 0, active: false },
    { id: '1', name: 'A', qty: 5, active: true },
    { id: 2, name: 'B', qty: null, active: true },
    { id: 3, name: 'A', qty: 5, active: false },
];
const columns: GridColumn<Item>[] = [
    { id: 'key', field: 'id', title: 'ID' },
    { id: 'name', field: 'name', title: 'Name' },
    { id: 'qty', field: 'qty', title: 'Count', format: () => 'text' },
    { id: 'active', field: 'active', title: 'Enabled' },
];
function request(query: Partial<GridQuery>): GridRequest {
    return {
        query: createQuery(query),
        searchColumns: ['name'],
        summaries: [
            { id: 'page', op: 'sum', column: 'qty', scope: 'page' },
            { id: 'avg', op: 'avg', column: 'qty', scope: 'filtered' },
        ],
    };
}

test('按原值稳定排序、空值置后，分页和全集分别汇总，不修改输入', () => {
    const data = runGridQuery(
        rows,
        columns,
        request({ sort: [{ column: 'qty', direction: 'desc' }], pageSize: 2, page: 99 }),
    );
    assert.deepEqual(
        data.filtered.map((row) => row.id),
        ['1', 3, 1, 2],
    );
    assert.equal(data.page, 2);
    assert.deepEqual(data.summaries, { page: 0, avg: 10 / 3 });
    assert.deepEqual(
        rows.map((row) => row.id),
        [1, '1', 2, 3],
    );
    validateRows(rows, 'id');
    assert.throws(() => validateRows([rows[0], rows[0]], 'id'));
});

test('搜索与嵌套条件相交，保留零值、布尔和键类型', () => {
    const data = runGridQuery(
        rows,
        columns,
        request({
            search: ' a ',
            filter: {
                op: 'and',
                items: [
                    { column: 'qty', op: 'between', values: [0, 5] },
                    {
                        op: 'or',
                        items: [
                            { column: 'active', op: 'eq', value: false },
                            { column: 'key', op: 'in', values: [1] },
                        ],
                    },
                ],
            },
        }),
    );
    assert.deepEqual(
        data.rows.map((row) => row.id),
        [1, 3],
    );
    assert.equal(runGridQuery(rows, columns, request({ search: '1' })).total, 0);
});

test('跨页组头附完整组统计及类型化路径，子组不占分页名额', () => {
    const req = request({
        pageSize: 2,
        page: 2,
        groupBy: [
            { column: 'name', direction: 'asc' },
            { column: 'active', direction: 'asc' },
        ],
    });
    const { groups, rows: page } = runGridQuery(rows, columns, {
        ...req,
        summaries: [{ id: 'qty', column: 'qty', op: 'sum', scope: 'group' }],
    });
    assert.equal(page.length, 2);
    assert.deepEqual(
        groups.map(({ start, end, continued, count }) => [start, end, continued, count]),
        [
            [0, 1, true, 3],
            [0, 1, false, 1],
            [1, 2, false, 1],
            [1, 2, false, 1],
        ],
    );
    assert.equal(groups[0].summaries.qty, 10);
    assert.notEqual(groups[1].key, groups[3].key);
});

test('远程只计算页汇总，校验页长、主键、全集汇总和越界空页', () => {
    const req = request({ pageSize: 2 });
    const result = { rows: rows.slice(0, 2), total: 4, summaries: { avg: 10 / 3, page: 90 } };
    assert.deepEqual(validateGridResult(result, req, 'id', columns), { avg: 10 / 3, page: 5 });
    for (const invalid of [
        { ...result, rows: [] },
        { ...result, rows: [rows[0], rows[0]] },
        { ...result, summaries: {} },
        { ...result, total: -1 },
    ]) {
        assert.throws(() => validateGridResult(invalid, req, 'id', columns));
    }
    assert.equal(validateGridResult({ ...result, rows: [] }, request({ page: 3, pageSize: 2 }), 'id', columns).page, 0);
});
