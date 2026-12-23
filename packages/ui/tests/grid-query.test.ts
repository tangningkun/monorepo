import assert from 'node:assert/strict';
import test from 'node:test';
import { applyGridFilters, createQuery, runGridQuery, validateGridResult, validateRows } from '../src/grid/core/query';
import { computed, effectScope, nextTick, shallowRef } from 'vue';
import type { GridColumn, GridFilter, GridLoad, GridQuery, GridRequest, GridResult } from '../src/grid/core/types';
import { useGridData } from '../src/grid/view/data';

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

/** 补齐默认查询、搜索列及汇总配置，使不同筛选条件可直接比较。 */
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

test('提交和重置筛选只替换检索条件并回首页，不修改原查询或排序分组', () => {
    const original = createQuery({
        page: 3,
        pageSize: 5,
        search: 'old',
        sort: [{ column: 'name', direction: 'asc' }],
        groupBy: [{ column: 'active', direction: 'desc' }],
    });
    const filtered = applyGridFilters(original, { search: ' A ', filter: { column: 'qty', op: 'eq', value: 0 } });
    assert.equal(original.page, 3);
    assert.equal(filtered.page, 1);
    assert.equal(filtered.search, 'A');
    assert.deepEqual(filtered.filter, { column: 'qty', op: 'eq', value: 0 });
    assert.deepEqual(applyGridFilters(filtered), { ...original, page: 1, search: '' });
});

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

test('提交列筛选时区分 false、零、空串与空值', () => {
    const samples = [
        { id: 'off', value: false },
        { id: 'zero', value: 0 },
        { id: 'blank', value: '' },
        { id: 'null', value: null },
        { id: 'missing' },
    ];
    const fields: GridColumn<(typeof samples)[number]>[] = [{ id: 'value', field: 'value', title: 'Value' }];
    const initial = createQuery();
    for (const [filter, keys] of [
        [{ column: 'value', op: 'eq', value: false }, ['off']],
        [{ column: 'value', op: 'eq', value: 0 }, ['zero']],
        [{ column: 'value', op: 'eq', value: '' }, ['blank']],
        [{ column: 'value', op: 'isNull' }, ['null', 'missing']],
    ] satisfies [GridFilter, string[]][]) {
        const query = applyGridFilters(initial, { filter });
        const result = runGridQuery(samples, fields, { query, searchColumns: [], summaries: [] });
        assert.deepEqual(
            result.rows.map(({ id }) => id),
            keys,
        );
    }
});

test('无搜索列时只放行空搜索，指定数值列时按原始零值搜索', () => {
    const empty = { ...request({ search: '  ' }), searchColumns: [] };
    assert.equal(runGridQuery(rows, columns, empty).total, rows.length);
    const zero = { ...request({ search: ' 0 ' }), searchColumns: [] };
    assert.equal(runGridQuery(rows, columns, zero).total, 0);
    assert.deepEqual(runGridQuery(rows, columns, { ...zero, searchColumns: ['qty'] }).rows, [rows[0]]);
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

for (const mode of ['支持中止', '迟到成功', '迟到失败']) {
    test(`远程网格${mode}时仅发布新查询的数据、汇总和状态，销毁后不再回写`, async (t) => {
        const scope = effectScope();
        t.after(() => scope.stop());
        const pending: {
            signal: AbortSignal;
            resolve: (value: GridResult<Item>) => void;
            reject: (error: Error) => void;
        }[] = [];
        /** 模拟主动取消的传输，或保留旧请求直到新查询完成后才交付。 */
        const load: GridLoad<Item> = (_, signal) =>
            new Promise((resolve, reject) => {
                pending.push({ signal, resolve, reject });
                if (mode === '支持中止') {
                    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
                }
            });
        const query = shallowRef(createQuery({ search: 'A', page: 2, pageSize: 2 }));
        const events: unknown[] = [];
        const grid = scope.run(() =>
            useGridData<Item>({
                columns: () => columns,
                rows: () => undefined,
                rowKey: () => 'id',
                load: () => load,
                summaries: () => request({}).summaries,
                query: computed(() => query.value),
                paging: computed(() => true),
                correctPage: (page) => events.push(page),
                onStart: (value) => events.push(value.query.search),
                onLoaded: (value) => events.push(value),
                onError: (error) => events.push(error),
            }),
        )!;
        query.value = createQuery({ search: 'B', pageSize: 2 });
        await nextTick();
        assert.ok(pending[0].signal.aborted);
        assert.equal(grid.isLoading.value, true);
        const latest = { rows: [rows[2]], total: 1, summaries: { avg: null } };
        pending[1].resolve(latest);
        await nextTick();
        assert.equal(grid.isLoading.value, false);
        if (mode === '迟到失败') {
            pending[0].reject(new Error('旧请求失败'));
        } else {
            pending[0].resolve({ rows: [], total: 1, summaries: { avg: 5 } });
        }
        await nextTick();
        assert.deepEqual(grid.data.value.rows, latest.rows);
        assert.deepEqual(grid.data.value.summaries, { avg: null, page: 0 });
        assert.equal(grid.data.value.total, 1);
        assert.equal(grid.loadFailure.value, undefined);
        assert.equal(grid.isLoading.value, false);
        assert.deepEqual(events, ['A', 'B', latest]);
        const reloading = grid.reload();
        scope.stop();
        assert.ok(pending[2].signal.aborted);
        pending[2].resolve(latest);
        await reloading;
        assert.deepEqual(events, ['A', 'B', latest, 'B']);
    });
}
