import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import test from 'node:test';
import { createClient, isRequestFailure, type RequestFailure } from '../src';

/** 暂存请求及其取消信号，由测试控制完成顺序和超时时间（毫秒）。 */
function controlled(timeoutMs = 0) {
    const pending: { signal: AbortSignal; finish(response: Response): void }[] = [];
    const client = createClient({
        baseURL: '/api',
        timeoutMs,
        transport: (_, options) =>
            new Promise<Response>((finish) => {
                pending.push({ signal: options!.signal!, finish });
            }),
    });
    return { client, pending };
}

/** 生成拒绝断言，同时核对错误类型和完整公开字段。 */
function failure(expected: RequestFailure) {
    return (error: unknown) => {
        assert.ok(isRequestFailure(error));
        assert.deepEqual(error, expected);
        return true;
    };
}

test('拼接基础地址并追加重复查询参数，保留原有查询串、锚点、0 和 false', async () => {
    let url = '';
    const client = createClient({
        baseURL: 'https://example.test/api/',
        transport: async (input) => {
            url = String(input);
            return Response.json({ total: 0 });
        },
    });
    const result = await client.request<{ total: number }>('/users?limit=10#list', {
        query: { q: 'a&b c', page: 0, enabled: false, role: ['a', 'b'], other: null, empty: undefined },
    });
    assert.equal(url, 'https://example.test/api/users?limit=10&q=a%26b+c&page=0&enabled=false&role=a&role=b#list');
    assert.equal(result.total, 0);
});

test('新增用户保留 enabled: false，重复用户名只返回规范化字段，改名后由调用方重新提交', async () => {
    const draft = { username: 'taken', displayName: '示例', enabled: false };
    const duplicate = { field: 'username', code: 'duplicate', message: '用户名已存在' };
    const writes: unknown[] = [];
    const client = createClient({
        baseURL: '/api',
        transport: async (_, init) => {
            const user = JSON.parse(String(init?.body));
            writes.push(user);
            if (user.username === 'taken') {
                return Response.json(
                    { fields: [{ ...duplicate, value: 'taken' }], debug: 'internal' },
                    { status: 422 },
                );
            }
            return Response.json({ ...user, id: 'u1' }, { status: 201 });
        },
    });
    /** 通过测试传输层提交草稿，验证请求体序列化和响应类型。 */
    const createUser = (body: typeof draft, signal: AbortSignal) =>
        client.request<typeof draft & { id: string }>('users', { method: 'POST', body, signal });
    const { signal } = new AbortController();
    await assert.rejects(createUser(draft, signal), failure({ kind: 'validation', fields: [duplicate] }));
    assert.deepEqual(writes, [draft]);
    const renamed = { ...draft, username: 'available' };
    assert.deepEqual(await createUser(renamed, signal), { ...renamed, id: 'u1' });
    assert.deepEqual(writes, [draft, renamed]);
});

test('FormData 交由传输层填充分隔符，Blob 上传和下载不经 JSON 转换', async () => {
    const file = new Blob(['示例'], { type: 'text/plain' });
    const form = new FormData();
    form.set('name', 'sample');
    const uploads: RequestInit[] = [];
    const client = createClient({
        baseURL: '/api',
        transport: async (_, init) => {
            uploads.push(init!);
            return new Response(file);
        },
    });
    const headers = new Headers({ 'Content-Type': 'application/json', 'X-Example': 'test' });
    const result = await client.request<Blob>('files', { method: 'POST', body: form, headers, responseType: 'blob' });
    await client.request<Blob>('files', { method: 'PUT', body: file, responseType: 'blob' });
    assert.equal(uploads[0].body, form);
    assert.equal(new Headers(uploads[0].headers).get('Content-Type'), null);
    assert.equal(new Headers(uploads[0].headers).get('X-Example'), 'test');
    assert.equal(headers.get('Content-Type'), 'application/json');
    assert.equal(uploads[1].body, file);
    assert.equal(await result.text(), '示例');
    assert.equal(result.type, 'text/plain');
});

test('区分 JSON null、空响应和异常内容，失败不带原始报文', async () => {
    const responses = [
        Response.json(null),
        new Response(null, { status: 204 }),
        new Response(''),
        new Response('<html>internal</html>'),
        Response.json({ fields: [{ field: 'name' }], debug: 'internal' }, { status: 400 }),
        new Response('internal', { status: 503, statusText: 'internal' }),
    ];
    const client = createClient({ baseURL: '/', transport: async () => responses.shift()! });
    /** 使用相同请求依次消费不同响应，隔离各类响应正文的解析行为。 */
    const request = () => client.request('data');
    assert.equal(await request(), null);
    assert.equal(await request(), undefined);
    assert.equal(await request(), undefined);
    await assert.rejects(request(), failure({ kind: 'server', status: 200, message: 'Invalid JSON response' }));
    await assert.rejects(request(), failure({ kind: 'server', status: 400, message: 'HTTP 400' }));
    await assert.rejects(request(), failure({ kind: 'server', status: 503, message: 'HTTP 503' }));
    assert.equal(isRequestFailure({ kind: 'validation', fields: [{ field: 'name' }] }), false);
    assert.equal(isRequestFailure({ kind: 'server', status: 500 }), false);
});

test('写操作断网不重发，不透出传输层异常', async () => {
    let calls = 0;
    const client = createClient({
        baseURL: '/api',
        transport: async () => {
            calls++;
            throw new TypeError('internal');
        },
    });
    await assert.rejects(client.request('users', { method: 'POST' }), failure({ kind: 'network' }));
    assert.equal(calls, 1);
});

test('主动取消不等待传输，已取消的调用不发送，结算后移除监听', async () => {
    const { client, pending } = controlled();
    const controller = new AbortController();
    const { signal } = controller;
    const request = client.request('list', { signal });
    controller.abort('internal');
    await assert.rejects(request, failure({ kind: 'aborted' }));
    await assert.rejects(client.request('list', { signal }), failure({ kind: 'aborted' }));
    assert.equal(pending.length, 1);
    assert.equal(pending[0].signal.aborted, true);
    pending[0].finish(Response.json('late'));
    const next = new AbortController();
    const result = client.request('list', { signal: next.signal });
    pending[1].finish(Response.json('done'));
    assert.equal(await result, 'done');
    assert.equal(getEventListeners(next.signal, 'abort').length, 0);
    next.abort();
    assert.equal(pending[1].signal.aborted, false);
});

test('同键仅取最新读取；旧调用清理不影响新调用、其他键或写操作', async () => {
    const { client, pending } = controlled();
    const options = { latestKey: 'users' };
    const first = client.request('users?q=a', options);
    const write = client.request('users', { ...options, method: 'POST' });
    const other = client.request('user', { latestKey: 'user' });
    assert.equal(pending[0].signal.aborted, false);
    const second = client.request('users?q=b', options);
    await assert.rejects(first, failure({ kind: 'aborted' }));
    const third = client.request('users?q=c', options);
    await assert.rejects(second, failure({ kind: 'aborted' }));
    assert.deepEqual(
        pending.map(({ signal }) => signal.aborted),
        [true, false, false, true, false],
    );
    pending[4].finish(Response.json('latest'));
    pending[3].finish(Response.json('late'));
    pending[2].finish(Response.json('other'));
    pending[1].finish(new Response(null, { status: 204 }));
    pending[0].finish(Response.json('oldest'));
    assert.deepEqual(await Promise.all([third, write, other]), ['latest', undefined, 'other']);
    const next = client.request('users', options);
    assert.equal(pending[4].signal.aborted, false);
    pending[5].finish(Response.json('next'));
    assert.equal(await next, 'next');
});

test('超时覆盖无视取消的传输及响应体读取，写入结果未知时仍只发送一次', async () => {
    const { client, pending } = controlled(20);
    const { signal } = new AbortController();
    const write = client.request('users', { signal, method: 'POST' });
    await assert.rejects(write, failure({ kind: 'timeout' }));
    assert.equal(pending.length, 1);
    assert.equal(pending[0].signal.aborted, true);
    assert.equal(getEventListeners(signal, 'abort').length, 0);
    pending[0].finish(Response.json('late'));
    const stream = new TransformStream<Uint8Array, Uint8Array>();
    const read = client.request('users', { timeoutMs: 10 });
    pending[1].finish(new Response(stream.readable));
    await assert.rejects(read, failure({ kind: 'timeout' }));
    assert.equal(pending[1].signal.aborted, true);
    await stream.writable.close();
});

test('写入已收到业务错误状态但正文超时时仍返回 timeout，且不重发', async () => {
    const { client, pending } = controlled();
    const stream = new TransformStream<Uint8Array, Uint8Array>();
    const write = client.request('users', { method: 'PATCH', timeoutMs: 20 });
    const response = new Response(stream.readable, { status: 422 });
    pending[0].finish(response);
    await assert.rejects(write, failure({ kind: 'timeout' }));
    assert.equal(response.bodyUsed, true);
    assert.equal(pending[0].signal.aborted, true);
    await stream.writable.close();
    assert.equal(pending.length, 1);
});
