import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { effectScope } from 'vue';
import { useTextCopy } from '../src/foundation/text-copy';

/** 每个用例独立控制写入结果，结束后还原 Node 的 navigator。 */
function setup(t: TestContext, writeText?: (text: string) => Promise<void>) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { clipboard: writeText ? { writeText } : undefined },
    });
    const scope = effectScope();
    t.after(() => {
        scope.stop();
        if (previous) {
            Object.defineProperty(globalThis, 'navigator', previous);
        } else {
            Reflect.deleteProperty(globalThis, 'navigator');
        }
    });
    return { ...scope.run(useTextCopy)!, scope };
}

test('异步取值失败可重试，剪贴板不可用时保留原文供手动复制', async (t) => {
    const { copy, reset, status } = setup(t);
    const manual: string[] = [];
    await copy(
        () => Promise.reject(new Error('unavailable')),
        (text) => manual.push(text),
    );
    assert.equal(status.value, 'failed');
    assert.deepEqual(manual, []);
    const source = '  A\n中文\n';
    await copy(
        () => Promise.resolve(source),
        (text) => manual.push(text),
    );
    assert.equal(status.value, 'manual');
    assert.deepEqual(manual, [source]);
    reset();
    assert.equal(status.value, 'idle');
});

test('新操作及作用域销毁均阻止过期文本写入剪贴板', async (t) => {
    const writes: string[] = [];
    const { copy, scope, status } = setup(t, async (text) => {
        writes.push(text);
    });
    const older = copy(() => Promise.resolve('old'));
    assert.equal(status.value, 'pending');
    await copy('new');
    await older;
    assert.equal(status.value, 'copied');
    const last = copy(() => Promise.resolve('late'));
    scope.stop();
    await last;
    await copy('disposed');
    assert.equal(status.value, 'idle');
    assert.deepEqual(writes, ['new']);
});

test('写入期间重置后，迟到的成功、拒绝均不更新提示或选中内容', async (t) => {
    const { copy, reset, status } = setup(t, async (text) => {
        if (text === 'deny') {
            throw new Error('denied');
        }
    });
    for (const value of ['ok', 'deny']) {
        const pending = copy(value, () => assert.fail('不应触发手动复制'));
        reset();
        await pending;
        assert.equal(status.value, 'idle');
    }
});
