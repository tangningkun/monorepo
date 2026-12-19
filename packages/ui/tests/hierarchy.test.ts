import assert from 'node:assert/strict';
import test from 'node:test';
import { effectScope, shallowReactive } from 'vue';
import { branches, choosePath, moveBranch, tracePath, treeSelection, visibleTree } from '../core/hierarchy';
import type { LoadChildren, Option, OptionKey } from '../core/types';
import { useBranches } from '../foundation/hierarchy';

const tree = branches([
    {
        value: 'root',
        label: '根',
        children: [
            { value: 0, label: '零' },
            { value: 'skip', label: '禁用', disabled: true },
            { value: 'group', label: '组', children: [{ value: '0', label: '零' }] },
        ],
    },
    { value: 'end', label: '末项' },
]);

test('树键盘移动只经过可见和可用的节点，折叠后从父项跳至下一分支', () => {
    const [root, end] = tree;
    const [first, disabled, group] = root.children ?? [];
    const rows = visibleTree(tree, new Set([root.id]));
    assert.equal(moveBranch(rows, first.id, 'ArrowDown'), group);
    assert.equal(moveBranch(rows, group.id, 'ArrowUp'), first);
    assert.equal(moveBranch(rows, end.id, 'ArrowDown'), root);
    assert.equal(moveBranch(rows, first.id, 'End'), end);
    assert.equal(moveBranch([disabled], undefined, 'Home'), undefined);
    assert.equal(moveBranch(visibleTree(tree, new Set()), root.id, 'ArrowDown'), end);
});

test('树父子默认独立，联动时半选向上传递，父项只批量切换可用后代', () => {
    const [root] = tree;
    const [first, disabled, group] = root.children ?? [];
    const keys = ['end'];
    assert.deepEqual(treeSelection(tree, keys, false).toggle(root), ['end', 'root']);
    const partial = treeSelection(tree, ['end', '0'], true);
    assert.equal(partial.states.get(group.id), true);
    assert.equal(partial.states.get(root.id), 'mixed');
    assert.equal(partial.states.get(first.id), false);
    assert.deepEqual(new Set(partial.toggle(first)), new Set(['end', '0', 0, 'root']));
    assert.deepEqual(new Set(treeSelection(tree, keys, true).toggle(root)), new Set(['end', 'root', 0, 'group', '0']));
    const all = treeSelection(tree, ['end', 'root'], true);
    assert.equal(all.states.get(disabled.id), false);
    assert.deepEqual(all.toggle(group), ['end', 0]);
    assert.deepEqual(all.toggle(root), keys);
    assert.deepEqual(keys, ['end']);
});

test('联动只写入已知分支，不将未知子树误报为已全选或已知叶子', () => {
    const roots = branches(
        [
            {
                value: 'p',
                label: '父',
                children: [
                    { value: 0, label: '叶', leaf: true },
                    { value: 1, label: '未知' },
                ],
            },
        ],
        true,
    );
    const [root] = roots;
    const [, unknown] = root.children ?? [];
    const keys = treeSelection(roots, [], true).toggle(root);
    assert.deepEqual(keys, [0]);
    const partial = treeSelection(roots, keys, true);
    assert.equal(partial.states.get(root.id), 'mixed');
    assert.equal(partial.toggle(unknown), keys);
    assert.deepEqual(partial.toggle(root), []);
});

test('级联只确认叶子，按完整键路径区分同名项、数字和字符串，不修改已有选择', () => {
    const roots = branches(
        [
            { value: 0, label: '同名', children: [{ value: 'a/b', label: '叶', children: [] }] },
            { value: '0', label: '同名', children: [{ value: 'a/b', label: '叶', leaf: true }] },
            { value: 1, label: '待加载' },
            { value: 2, label: '禁用', disabled: true, leaf: true },
        ],
        true,
    );
    const [, first] = tracePath(roots, [0, 'a/b']);
    const [, second] = tracePath(roots, ['0', 'a/b']);
    const single = choosePath([], first, false);
    assert.deepEqual(single, [0, 'a/b']);
    for (const node of [first, roots[0], roots[2], roots[3]]) {
        assert.equal(choosePath(single, node, false), single);
    }
    const both = choosePath(choosePath([], first, true), second, true);
    assert.deepEqual(choosePath(both, first, true), [['0', 'a/b']]);
    assert.deepEqual(both, [
        [0, 'a/b'],
        ['0', 'a/b'],
    ]);
});

function lazyTree() {
    const requests: {
        signal: AbortSignal;
        resolve: (options: readonly Option[]) => void;
        reject: (error: unknown) => void;
    }[] = [];
    const errors: { error: unknown; path: OptionKey[] }[] = [];
    const loadChildren: LoadChildren = (_, signal) =>
        new Promise((resolve, reject) => {
            requests.push({ signal, resolve, reject });
        });
    const props = shallowReactive({
        options: [
            { value: 0, label: '甲' },
            { value: 1, label: '乙' },
        ],
        loadChildren,
    });
    const scope = effectScope();
    const data = scope.run(() => useBranches(props, (error, _, path) => errors.push({ error, path })));
    assert.ok(data);
    return { ...data, scope, requests, errors, props };
}

test('懒加载按分支去重，取消重发后迟到响应不能覆盖结果或结束新请求', async (t) => {
    const { roots, load, cancel, requests, pending, errors, scope } = lazyTree();
    t.after(() => scope.stop());
    const [first, second] = roots.value;
    const old = load(first);
    await load(first);
    const other = load(second);
    cancel(first.path);
    const fresh = load(first);
    assert.equal(requests.length, 3);
    assert.ok(requests[0].signal.aborted);
    assert.ok(!requests[1].signal.aborted);
    requests[0].resolve([{ value: 'stale', label: '过期' }]);
    await old;
    assert.equal(roots.value[0].children, undefined);
    assert.ok(pending.has(first.id));
    requests[2].resolve([]);
    requests[1].resolve([{ value: 2, label: '丙', leaf: true }]);
    await Promise.all([fresh, other]);
    assert.deepEqual(roots.value[0].children, []);
    assert.equal(tracePath(roots.value, [1, 2]).length, 2);
    await load(first);
    assert.equal(requests.length, 3);
    assert.deepEqual(errors, []);
});

test('失败可在原节点重试，选项更换及作用域销毁取消请求并忽略迟到错误', async () => {
    const { roots, load, requests, failed, errors, props, scope } = lazyTree();
    const [node] = roots.value;
    const failure = new Error('加载失败');
    const initial = load(node);
    requests[0].reject(failure);
    await initial;
    assert.ok(failed.has(node.id));
    const retry = load(node);
    assert.ok(!failed.has(node.id));
    requests[1].resolve([]);
    await retry;
    assert.deepEqual(roots.value[0].children, []);
    const stale = load(roots.value[1]);
    props.options = [{ value: 0, label: '新选项' }];
    assert.ok(requests[2].signal.aborted);
    assert.equal(roots.value[0].children, undefined);
    const last = load(roots.value[0]);
    scope.stop();
    assert.ok(requests[3].signal.aborted);
    requests[2].reject(failure);
    requests[3].reject(failure);
    await Promise.all([stale, last]);
    assert.deepEqual(errors, [{ error: failure, path: [0] }]);
});
