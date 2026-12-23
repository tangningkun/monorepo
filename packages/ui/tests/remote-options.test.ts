import assert from 'node:assert/strict';
import test from 'node:test';
import { effectScope, ref } from 'vue';
import type { Option, OptionKey } from '../src/core/types';
import { usePagedQuery, type PageResult } from '../src/foundation/paged-query';
import { useRemoteOptions } from '../src/foundation/remote-options';

/** 让测试控制忽略取消信号的请求完成次序，覆盖成功、失败和清理分支。 */
function deferred<T>() {
    let resolve!: (result: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((yes, no) => {
        resolve = yes;
        reject = no;
    });
    return { resolve, reject, promise };
}

const first = { value: 0, label: '甲' };
const second = { value: '0', label: '乙' };

test('旧查询成功、失败或执行 finally 均不影响新结果和加载标记；释放后不可回写', async () => {
    const scope = effectScope();
    const requests = new Map<string, ReturnType<typeof deferred<PageResult<Option>>> & { signal: AbortSignal }>();
    const remote = scope.run(() =>
        useRemoteOptions({
            debounceMs: 0,
            /** 模拟无法中断的传输，收到取消信号后仍允许迟到的响应。 */
            load({ keyword }, signal) {
                const pending = deferred<PageResult<Option>>();
                requests.set(keyword, { ...pending, signal });
                return pending.promise;
            },
        }),
    )!;
    const older = remote.search('OLD');
    const newer = remote.search(' NEW ');
    assert.ok(requests.get('OLD')!.signal.aborted);
    requests.get('')!.reject(new Error('old'));
    await Promise.resolve();
    assert.equal(remote.loading.value, true);
    assert.equal(remote.failure.value, undefined);
    requests.get('NEW')!.resolve({ items: [second], hasMore: false });
    await newer;
    requests.get('OLD')!.resolve({ items: [first], hasMore: true });
    await older;
    assert.deepEqual(remote.options.value, [second]);
    assert.equal(remote.hasMore.value, false);
    const last = remote.search('end');
    scope.stop();
    assert.ok(requests.get('end')!.signal.aborted);
    requests.get('end')!.resolve({ items: [first], hasMore: true });
    await last;
    assert.deepEqual(remote.options.value, []);
});

test('追加只允许一个请求，重试原页按键去重，清空搜索不丢失已选标签', async () => {
    const scope = effectScope();
    const selected = ref<OptionKey>();
    const calls: number[] = [];
    const remote = scope.run(() =>
        useRemoteOptions({
            pageSize: 2,
            debounceMs: 0,
            selected: () => selected.value,
            /** 第二页首次失败，重试时首项与上一页重叠。 */
            async load({ page, keyword }) {
                calls.push(page);
                if (calls.length === 2) {
                    throw new Error('offline');
                }
                return {
                    items: keyword ? [] : page === 1 ? [first] : [first, second],
                    hasMore: !keyword && page === 1,
                };
            },
        }),
    )!;
    await Promise.resolve();
    const pending = remote.nextPage();
    assert.ok(remote.loadingMore.value);
    await remote.nextPage();
    await pending;
    assert.equal(remote.failure.value?.page, 2);
    assert.deepEqual(remote.options.value, [first]);
    await remote.retry();
    await remote.nextPage();
    assert.deepEqual(calls, [1, 2, 2]);
    assert.deepEqual(remote.options.value, [first, second]);
    selected.value = '0';
    await remote.search('nomatch');
    assert.deepEqual(remote.options.value, []);
    assert.deepEqual(remote.selected.value, [second]);
    await remote.search('');
    assert.deepEqual(remote.selected.value, [second]);
    selected.value = undefined;
    assert.deepEqual(remote.selected.value, []);
    scope.stop();
});

test('回填独立于检索，区分数字与字符串，多选变更及换源丢弃旧标签，部分失败仅重试缺失值', async () => {
    const scope = effectScope();
    const source = ref('a');
    const selected = ref<OptionKey[]>([0, '0', 0]);
    const old = deferred<readonly Option[]>();
    const calls: (readonly OptionKey[])[] = [];
    const remote = scope.run(() =>
        useRemoteOptions({
            source: () => source.value,
            selected: () => selected.value,
            load: async () => ({ items: [], hasMore: false }),
            /** 分别模拟过期、缺失和恢复后的标签。 */
            resolve(keys) {
                calls.push(keys);
                return calls.length === 1
                    ? old.promise
                    : Promise.resolve(calls.length === 2 ? [second] : [{ ...first, label: '丙' }]);
            },
        }),
    )!;
    source.value = 'b';
    await Promise.resolve();
    old.resolve([first, second]);
    await old.promise;
    assert.ok(remote.labelFailure.value);
    assert.deepEqual(
        remote.selected.value.map(({ label }) => label),
        ['0', '乙'],
    );
    await remote.resolveSelected();
    assert.deepEqual(calls, [[0, '0'], [0, '0'], [0]]);
    assert.deepEqual(
        remote.selected.value.map(({ label }) => label),
        ['丙', '乙'],
    );
    assert.equal(remote.labelFailure.value, undefined);
    assert.deepEqual(remote.options.value, []);
    selected.value = ['0'];
    assert.deepEqual(remote.selected.value, [second]);
    scope.stop();
});

test('未知总数遇到连续空页时只回退一次，矛盾的续页信号不得覆盖已读数据', async (t) => {
    const scope = effectScope();
    t.after(() => scope.stop());
    const reads: number[] = [];
    const pages = scope.run(() =>
        usePagedQuery<number>(async ({ page }) => {
            reads.push(page);
            return { items: page === 1 ? [0] : [], hasMore: page <= 2 };
        }),
    )!;
    await pages.loadPage();
    await pages.loadPage(4);
    assert.deepEqual(reads, [1, 4, 3]);
    assert.equal(pages.failure.value?.page, 4);
    await pages.nextPage();
    assert.deepEqual(reads, [1, 4, 3, 2]);
    assert.equal(pages.failure.value?.page, 2);
    assert.deepEqual(pages.items.value, [0]);
    assert.equal(pages.page.value, 1);
});

test('未知总数分页保留旧页，失败按原偏移重试；末页消失最多回退一次，清空后忽略迟到响应', async () => {
    const scope = effectScope();
    const skips: number[] = [];
    const late = deferred<PageResult<number>>();
    const pages = scope.run(() =>
        usePagedQuery<number>(
            async ({ skip }) => {
                skips.push(skip);
                if (skips.length === 2) {
                    throw new Error('offline');
                }
                if (skips.length >= 6) {
                    return late.promise;
                }
                return { items: skips.length === 4 ? [] : [skip], hasMore: skip === 0 };
            },
            { pageSize: 20 },
        ),
    )!;
    await pages.loadPage();
    await pages.nextPage();
    assert.equal(pages.page.value, 1);
    assert.deepEqual(pages.items.value, [0]);
    await pages.retry();
    assert.deepEqual(pages.items.value, [20]);
    await pages.loadPage();
    assert.deepEqual(skips, [0, 20, 20, 20, 0]);
    assert.equal(pages.page.value, 1);
    const pending = pages.nextPage();
    pages.clear();
    late.resolve({ items: [20], hasMore: false });
    await pending;
    assert.equal(pages.loaded.value, false);
    assert.deepEqual(pages.items.value, []);
    scope.stop();
});
