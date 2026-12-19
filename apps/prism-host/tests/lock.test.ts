import assert from 'node:assert/strict';
import test from 'node:test';
import { clearNotifications, loadNotifications, saveNotifications } from '@prism/mock';
import { createScreenLock, matchesScreenLock } from '../src/components/screenLock';

test('相同临时密码每次锁屏生成不同记录，刷新只需保留记录即可校验原始输入', async () => {
    const password = ' 临时口令 42 ';
    const record = await createScreenLock(password);
    assert.equal(record.includes(password), false);
    assert.notEqual(await createScreenLock(password), record);
    assert.equal(await matchesScreenLock(password.trim(), record), false);
    assert.equal(await matchesScreenLock(password, record), true);
});

test('缺失或损坏的记录不能解锁', async () => {
    for (const record of [null, '', 'bad record', 'v1:00:00']) {
        assert.equal(await matchesScreenLock('password', record), false);
    }
});

test('通知时间、已读、移除和空列表跨挂载保留，注销后恢复示例通知', (t) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    const data = new Map<string, string>();
    Object.defineProperty(globalThis, 'sessionStorage', {
        configurable: true,
        value: {
            getItem: (key: string) => data.get(key) ?? null,
            setItem: (key: string, value: string) => data.set(key, value),
            removeItem: (key: string) => data.delete(key),
        },
    });
    t.after(() => {
        if (original) {
            Object.defineProperty(globalThis, 'sessionStorage', original);
        } else {
            Reflect.deleteProperty(globalThis, 'sessionStorage');
        }
    });
    const initial = loadNotifications();
    assert.deepEqual(loadNotifications(), initial);
    const remaining = initial.slice(1).map((item) => ({ ...item, read: true }));
    saveNotifications(remaining);
    assert.deepEqual(loadNotifications(), remaining);
    saveNotifications([]);
    assert.deepEqual(loadNotifications(), []);
    clearNotifications();
    assert.ok(loadNotifications().some((item) => !item.read));
});
