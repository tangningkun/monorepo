import assert from 'node:assert/strict';
import test from 'node:test';
import { effectScope } from 'vue';
import type {
    GridChange,
    GridColumn,
    GridEditing,
    GridIssue,
    GridSave,
    RowIdentity,
    SaveResult,
} from '../src/grid/core/types';
import { useGridEditing } from '../src/grid/view/editing';

interface Item {
    id: number | string;
    name: string;
    count: number;
    done: boolean;
}

const original = Object.freeze({ id: 1, name: 'A', count: 0, done: false });
const second = Object.freeze({ ...original, id: '1', name: 'B' });
const columns: GridColumn<Item>[] = [
    { id: 'key', field: 'id', title: '编号' },
    { id: 'title', field: 'name', title: '名称', required: true },
    {
        id: 'number',
        field: 'count',
        title: '数量',
        required: true,
        editor: 'number',
        validate: (value, row) => (row.done && !value ? '数量必须大于零' : undefined),
    },
    { id: 'flag', field: 'done', title: '完成', required: true, editor: 'checkbox' },
    { id: 'derived', title: '计算列', value: (row) => row.count * 2 },
];
const [id, name, count, done, derived] = columns;

/** 从只读行创建指定模式的编辑会话，记录提交、取消与错误回调以验证草稿隔离。 */
function setup(mode: GridEditing<Item>['mode'], save?: GridSave<Item>, remote = false, key: RowIdentity<Item> = 'id') {
    const scope = effectScope();
    const editing: GridEditing<Item> = { mode, allowAdd: true, allowUpdate: true, allowDelete: true };
    const state = {
        rows: Object.freeze([original, second]) as readonly Item[],
        starts: [] as GridChange<Item>[],
        errors: [] as (readonly GridIssue<Item>[])[],
        saved: [] as SaveResult<Item>[],
        cancelled: 0,
        emitted: 0,
    };
    const grid = scope.run(() =>
        useGridEditing<Item>({
            rows: () => state.rows,
            columns: () => columns,
            rowKey: () => key,
            editing: () => editing,
            save: () => save,
            remote: () => remote,
            message: (value) => value,
            onStart: (change) => state.starts.push(change),
            onError: (issues) => state.errors.push(issues),
            onSaved: (result) => state.saved.push(result),
            onCancel: () => state.cancelled++,
            onRows: (rows) => {
                state.rows = rows;
                state.emitted++;
            },
        }),
    )!;
    return { ...grid, editing, scope, state };
}

test('单元格只写当前可编辑列，取消不修改原行，权限关闭时不能创建草稿', () => {
    const grid = setup('cell');
    grid.startEdit(1, id.id);
    grid.startEdit(1, derived.id);
    assert.equal(grid.changes.value.length, 0);
    grid.startEdit(1, name.id);
    grid.startEdit('1', count.id);
    grid.setValue(0, count, 4);
    grid.setValue(0, name, 'C');
    assert.equal(grid.activeColumn.value, name.id);
    assert.deepEqual(grid.draft(0), { ...original, name: 'C' });
    assert.equal(grid.state.starts.length, 1);
    grid.cancelChanges();
    assert.equal(grid.activeColumn.value, undefined);
    assert.equal(grid.state.cancelled, 1);
    assert.equal(grid.state.rows[0], original);
    Object.assign(grid.editing, { allowUpdate: false, allowAdd: false, allowDelete: false });
    grid.startEdit(1);
    grid.addRow();
    grid.removeRow(1);
    assert.equal(grid.changes.value.length, 0);
    grid.scope.stop();
});

test('批量合并补丁，更新后删除只保留删除，撤销新增不会提交，数字键与字符串键独立', async () => {
    const grid = setup('batch');
    grid.startEdit(1);
    grid.startEdit(1);
    grid.setValue(0, id, 5);
    grid.setValue(0, name, 'C');
    grid.setValue(0, count, 3);
    grid.setValue(0, count, 0);
    grid.startEdit('1');
    grid.setValue(1, name, 'D');
    grid.removeRow('1');
    grid.addRow();
    grid.discard(2);
    assert.deepEqual(grid.changes.value, [
        { type: 'update', key: 1, original, patch: { name: 'C' } },
        { type: 'remove', key: '1', original: second },
    ]);
    const seed = Object.freeze({ name: 'E' });
    grid.editing.createRow = () => original;
    grid.addRow(seed);
    grid.setValue(2, id, 2);
    assert.equal(await grid.saveChanges(), true);
    assert.deepEqual(grid.state.rows, [
        { ...original, name: 'C' },
        { ...original, ...seed, id: 2 },
    ]);
    assert.equal(grid.state.emitted, 1);
    assert.equal(grid.changes.value.length, 0);
    grid.scope.stop();
});

test('整批校验合并草稿，允许零和 false，失败保留草稿并在撤销后同步错误下标', async () => {
    const grid = setup('batch');
    grid.startEdit(1);
    grid.startEdit('1');
    grid.setValue(1, done, true);
    grid.addRow({ ...original, name: '   ' });
    assert.equal(await grid.saveChanges(), false);
    assert.deepEqual(grid.issues.value, [
        { changeIndex: 1, field: 'count', message: '数量必须大于零' },
        { changeIndex: 2, field: 'name', message: 'required' },
        { changeIndex: 2, field: 'id', message: 'invalid' },
    ]);
    assert.equal(grid.state.emitted, 0);
    grid.discard(1);
    assert.deepEqual(
        grid.issues.value.map((issue) => issue.changeIndex),
        [1, 1],
    );
    grid.setValue(1, name, 'C');
    grid.setValue(1, id, 0);
    assert.equal(await grid.saveChanges(), true);
    assert.equal(grid.state.rows[2].id, 0);
    grid.scope.stop();
});

test('本地新增必须有主键，函数主键不得通过更新变更；外部修改不能被旧草稿覆盖', async () => {
    const grid = setup('popup', undefined, false, (row) => row.name);
    grid.startEdit('A');
    grid.setValue(0, name, 'renamed');
    assert.equal(await grid.saveChanges(), false);
    grid.setValue(0, name, 'A');
    grid.setValue(0, count, 2);
    grid.state.rows = [{ ...original, count: 4 }, second];
    assert.equal(await grid.saveChanges(), false);
    assert.equal(grid.state.rows[0].count, 4);
    grid.scope.stop();
    const local = setup('row');
    local.addRow({ name: 'X', count: 0, done: false });
    assert.equal(await local.saveChanges(), false);
    assert.equal(local.issues.value[0].field, 'id');
    local.scope.stop();
});

test('空补丁不提交；服务端错误映射回原草稿，重试以服务端规范化后的行和新键为准', async () => {
    const submitted: (readonly GridChange<Item>[])[] = [];
    const inserted = { ...original, id: 7, name: 'NEW' };
    const updated = { ...second, name: 'UPDATED' };
    const grid = setup('batch', async (changes) => {
        submitted.push(changes);
        if (submitted.length === 1) {
            return { ok: false, issues: [{ changeIndex: 1, field: 'name', message: '冲突' }] };
        }
        const insert = changes[1];
        assert.equal(insert.type, 'insert');
        return { ok: true, inserted: [{ clientId: insert.clientId, row: inserted }], updated: [updated], removed: [] };
    });
    grid.startEdit(1);
    grid.setValue(0, name, 'changed');
    grid.setValue(0, name, 'A');
    assert.equal(await grid.saveChanges(), true);
    assert.equal(submitted.length, 0);
    grid.startEdit(1);
    grid.startEdit('1');
    grid.setValue(1, name, 'updated');
    grid.addRow({ name: 'new', count: 0, done: false });
    assert.equal(await grid.saveChanges(), false);
    assert.equal(grid.issues.value[0].changeIndex, 2);
    assert.equal(submitted[0].length, 2);
    assert.ok(Object.isFrozen(submitted[0]));
    assert.equal(await grid.saveChanges(), true);
    assert.deepEqual(grid.state.rows, [original, updated, inserted]);
    assert.equal(grid.state.saved.length, 1);
    grid.scope.stop();
});

test('写入期间外部修改同一行时，不用返回结果覆盖新值', async () => {
    const grid = setup('row', async () => ({
        ok: true,
        inserted: [],
        updated: [{ ...original, count: 2 }],
        removed: [],
    }));
    grid.startEdit(1);
    grid.setValue(0, count, 2);
    const pending = grid.saveChanges();
    grid.setValue(0, count, 8);
    grid.state.rows = [{ ...original, count: 4 }, second];
    assert.equal(await pending, false);
    assert.equal(grid.state.emitted, 0);
    assert.equal(grid.draft(0).count, 2);
    assert.equal(grid.state.rows[0].count, 4);
    grid.scope.stop();
});

test('远程写入互斥，取消和卸载中止请求并忽略晚到结果；成功只通知重新读取', async () => {
    const requests: { signal: AbortSignal; resolve: (result: SaveResult<Item>) => void }[] = [];
    const grid = setup('row', (_, signal) => new Promise((resolve) => requests.push({ signal, resolve })), true);
    const success = { ok: true, inserted: [], updated: [], removed: [1] } as const;
    grid.removeRow(1);
    const stale = grid.saveChanges();
    assert.equal(await grid.saveChanges(), false);
    grid.discard(0);
    assert.equal(grid.changes.value.length, 1);
    grid.cancelChanges();
    assert.ok(requests[0].signal.aborted);
    grid.removeRow(1);
    const current = grid.saveChanges();
    requests[0].resolve(success);
    assert.equal(await stale, false);
    assert.equal(grid.isSaving.value, true);
    requests[1].resolve(success);
    assert.equal(await current, true);
    assert.equal(grid.state.emitted, 0);
    assert.equal(grid.changes.value.length, 0);
    grid.removeRow(1);
    const disposed = grid.saveChanges();
    grid.scope.stop();
    assert.ok(requests[2].signal.aborted);
    requests[2].resolve(success);
    assert.equal(await disposed, false);
    assert.deepEqual(grid.state.saved, [success]);
    assert.deepEqual(grid.state.errors, []);
});

test('缓存停用中止保存但保留草稿，迟到结果不能清空重新提交的状态', async () => {
    const requests: { signal: AbortSignal; resolve: (result: SaveResult<Item>) => void }[] = [];
    const grid = setup('popup', (_, signal) => new Promise((resolve) => requests.push({ signal, resolve })), true);
    const success = { ok: true, inserted: [], updated: [], removed: [1] } as const;
    grid.removeRow(1);
    const stale = grid.saveChanges();
    grid.suspend();
    assert.ok(requests[0].signal.aborted);
    assert.equal(grid.changes.value.length, 1);
    const retry = grid.saveChanges();
    requests[0].resolve(success);
    assert.equal(await stale, false);
    assert.equal(grid.isSaving.value, true);
    requests[1].resolve(success);
    assert.equal(await retry, true);
    assert.deepEqual(grid.state.saved, [success]);
    grid.scope.stop();
});

test('缺少远程写入适配器或写入抛错时保留草稿并报告失败', async () => {
    for (const save of [
        undefined,
        async () => {
            throw new Error('offline');
        },
    ]) {
        const grid = setup('row', save, true);
        grid.removeRow(1);
        assert.equal(await grid.saveChanges(), false);
        assert.equal(grid.isSaving.value, false);
        assert.equal(grid.changes.value.length, 1);
        assert.deepEqual(grid.state.errors, [[{ changeIndex: 0, message: 'failed' }]]);
        assert.equal(grid.state.emitted, 0);
        grid.scope.stop();
    }
});
