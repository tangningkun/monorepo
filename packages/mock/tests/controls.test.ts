import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import test from 'node:test';
import { mockDelay } from '@prism/mock';

test('模拟等待正常完成后移除取消监听', async () => {
    const { signal } = new AbortController();
    await mockDelay(0, signal);
    assert.equal(getEventListeners(signal, 'abort').length, 0);
});

test('模拟等待取消后清理定时器及监听，已取消时不新建等待', async (t) => {
    const schedule = t.mock.method(globalThis, 'setTimeout');
    const clear = t.mock.method(globalThis, 'clearTimeout');
    const controller = new AbortController();
    const { signal } = controller;
    const reason = new Error('Demo cancelled');
    const attempt = mockDelay(0, signal);
    controller.abort(reason);
    await assert.rejects(attempt, (error) => error === reason);
    assert.equal(getEventListeners(signal, 'abort').length, 0);

    await assert.rejects(mockDelay(0, signal), (error) => error === reason);
    assert.equal(schedule.mock.callCount(), 1);
    assert.equal(clear.mock.callCount(), 1);
    assert.equal(clear.mock.calls[0].arguments[0], schedule.mock.calls[0].result);
    assert.equal(getEventListeners(signal, 'abort').length, 0);
});
