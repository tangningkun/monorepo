import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from 'vue';
import { createSession, installPermissions, usePermission, type SessionApi, type SessionView } from '../src';

const view = { user: { id: 'one', displayName: '甲' }, roles: ['editor'], permissions: ['tasks.edit'] };
const other = { user: { id: 'two', displayName: '乙' }, roles: [], permissions: [] };
const input = { username: 'two', password: 'test' };
const unauthorized = { kind: 'unauthorized', status: 401, message: 'Unauthorized' };
const forbidden = { kind: 'forbidden', status: 403, message: 'Forbidden' };

function api(overrides: Partial<SessionApi> = {}): SessionApi {
    return { current: async () => view, signIn: async () => other, signOut: async () => {}, ...overrides };
}

function pending<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => {
        resolve = done;
    });
    return { promise, resolve };
}

test('首次恢复共享一个请求，只发布冻结的白名单资料；未注入或取消订阅后不再获得授权', async () => {
    const response = pending<SessionView>();
    let calls = 0;
    const session = createSession(
        api({
            current: () => {
                calls++;
                return response.promise;
            },
        }),
    );
    const app = createApp({});
    assert.equal(app.runWithContext(usePermission).hasPermission('tasks.edit'), false);
    installPermissions(app, session.source);
    const local = app.runWithContext(usePermission);
    const seen: (SessionView | null)[] = [];
    const stop = session.source.subscribe((value) => seen.push(value));
    const first = session.restore();
    assert.equal(first, session.restore());
    assert.equal(session.phase.value, 'restoring');
    assert.equal(local.hasRole('editor'), false);
    const payload = {
        ...view,
        permissions: [...view.permissions],
        user: { ...view.user, internal: true },
        extra: true,
    };
    response.resolve(payload);
    await first;
    await session.restore();
    assert.equal(calls, 1);
    payload.permissions.length = 0;
    const snapshot = session.source.current();
    assert.deepEqual(snapshot, view);
    assert.ok(snapshot && [snapshot, snapshot.user, snapshot.roles, snapshot.permissions].every(Object.isFrozen));
    assert.equal(local.hasPermission('tasks.edit'), true);
    assert.equal(local.hasRole('editor'), true);
    stop();
    await session.signOut();
    assert.deepEqual(seen, [view]);
    assert.equal(local.snapshot.value, null);
});

test('未配置不允许登录，恢复断网可重试；恢复或登录返回 401 不触发会话过期', async () => {
    const missing = createSession(undefined);
    await missing.restore();
    await assert.rejects(missing.signIn(input), { kind: 'aborted' });
    assert.equal(missing.phase.value, 'unconfigured');
    let attempts = 0;
    const ended: string[] = [];
    const session = createSession(
        api({
            current: async () => {
                throw ++attempts === 1 ? { kind: 'network' } : unauthorized;
            },
            signIn: async () => {
                throw unauthorized;
            },
        }),
        { onEnd: (reason) => ended.push(reason) },
    );
    await session.restore();
    assert.equal(session.phase.value, 'failed');
    await session.restore();
    assert.equal(attempts, 1);
    await session.retry();
    assert.equal(session.phase.value, 'anonymous');
    await assert.rejects(session.signIn(input), unauthorized);
    assert.equal(session.snapshot.value, null);
    assert.deepEqual(ended, []);
});

test('重复登录只发送一次；调用方取消后即使返回成功也不发布身份', async () => {
    const result = pending<SessionView>();
    let count = 0;
    const session = createSession(
        api({
            current: async () => null,
            signIn: async () => {
                count++;
                return result.promise;
            },
        }),
    );
    await session.restore();
    const controller = new AbortController();
    const request = session.signIn(input, controller.signal);
    assert.equal(session.signIn(input), request);
    controller.abort();
    result.resolve(other);
    await assert.rejects(request, { kind: 'aborted' });
    assert.equal(count, 1);
    assert.equal(session.phase.value, 'anonymous');
    await session.signIn(input);
    assert.deepEqual(session.snapshot.value, other);
});

test('受保护的 403 保留身份；两个在途 401 只结束一次会话，随后不再调用业务接口', async () => {
    const events: string[] = [];
    const session = createSession(api(), {
        onForbidden: () => events.push('forbidden'),
        onEnd: (reason) => events.push(reason),
    });
    await session.restore();
    await assert.rejects(
        session.run(() => Promise.reject(forbidden)),
        forbidden,
    );
    assert.deepEqual(session.snapshot.value, view);
    const expired = () => session.run(() => Promise.reject(unauthorized));
    await Promise.all([assert.rejects(expired(), unauthorized), assert.rejects(expired(), { kind: 'aborted' })]);
    await assert.rejects(
        session.run(() => assert.fail('anonymous')),
        { kind: 'aborted' },
    );
    assert.deepEqual(events, ['forbidden', 'expired']);
    assert.equal(session.snapshot.value, null);
});

test('刷新撤权中止旧请求；当前账号变更时要求重新登录而非切换到其他身份', async () => {
    let next: SessionView = view;
    const session = createSession(api({ current: async () => next }));
    await session.restore();
    const result = pending<string>();
    const operation = session.run(() => result.promise);
    next = { ...view, permissions: [] };
    await session.refresh();
    assert.equal(session.hasPermission('tasks.edit'), false);
    result.resolve('old');
    await assert.rejects(operation, { kind: 'aborted' });
    next = other;
    await session.refresh();
    assert.equal(session.phase.value, 'anonymous');
});

test('退出立即清空本地状态并中止请求，远程失败不恢复旧用户，晚到响应不能使新用户失效', async () => {
    const result = pending<void>();
    const session = createSession(
        api({
            signOut: async () => {
                await result.promise;
                throw { kind: 'network' };
            },
        }),
    );
    await session.restore();
    const old = pending<void>();
    let signal!: AbortSignal;
    const request = session.run(async (current) => {
        signal = current;
        await old.promise;
        throw unauthorized;
    });
    const logout = session.signOut();
    assert.equal(signal.aborted, true);
    assert.equal(session.snapshot.value, null);
    assert.equal(session.signOut(), logout);
    await assert.rejects(session.signIn(input), { kind: 'aborted' });
    result.resolve();
    await logout;
    assert.equal(session.logoutFailed.value, true);
    await session.signIn(input);
    old.resolve();
    await assert.rejects(request, { kind: 'aborted' });
    assert.deepEqual(session.snapshot.value, other);
});

test('结束会话后，忽略取消的恢复请求不会覆盖新账号', async () => {
    const response = pending<SessionView>();
    const session = createSession(api({ current: () => response.promise }));
    const restore = session.restore();
    await session.signOut();
    await session.signIn(input);
    response.resolve(view);
    await restore;
    assert.deepEqual(session.snapshot.value, other);
});
