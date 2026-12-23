import assert from 'node:assert/strict';
import test from 'node:test';
import { createClient, isRequestFailure } from '@prism/request';
import { createSessionApi, type SessionView } from '../src';

const paths = { signIn: '/start', current: '/me', signOut: '/end' };
const credentials = { username: 'tester', password: ' test input ' };
const view: SessionView = { user: { id: 'u1', displayName: '测试' }, roles: ['reader'], permissions: ['list'] };

/** 按调用顺序返回响应，保留请求记录供会话契约断言。 */
function setup(...responses: Response[]) {
    const calls: { url: string; init: RequestInit }[] = [];
    const client = createClient({
        baseURL: '/session',
        transport: async (url, init) => {
            calls.push({ url: String(url), init: init! });
            return responses.shift()!;
        },
    });
    return { api: createSessionApi(client, paths), calls, signal: new AbortController().signal };
}

test('按配置路径携带会话，登录仅发送账号密码，返回值仅保留公开会话字段', async () => {
    const raw = { ...view, token: 'discard', user: { ...view.user, email: 'discard' } };
    const { api, calls, signal } = setup(Response.json(raw), Response.json(raw), Response.json({ ok: true }));
    const input = { ...credentials, remember: true };
    assert.deepEqual(await api.signIn(input, signal), view);
    assert.deepEqual(await api.current(signal), view);
    assert.equal(await api.signOut(signal), undefined);
    assert.deepEqual(
        calls.map(({ url, init }) => [url, init.method, init.credentials]),
        [
            ['/session/start', 'POST', 'include'],
            ['/session/me', 'GET', 'include'],
            ['/session/end', 'POST', 'include'],
        ],
    );
    assert.equal(new Headers(calls[0].init.headers).get('Content-Type'), 'application/json');
    assert.deepEqual(JSON.parse(String(calls[0].init.body)), credentials);
    assert.equal(calls[1].init.body, undefined);
    assert.equal(calls[2].init.body, undefined);
    for (const { init } of calls) {
        assert.equal(new Headers(init.headers).has('Authorization'), false);
    }
});

test('仅当前会话允许匿名或无内容；登录缺少会话、角色或身份字段格式异常均拒绝', async () => {
    const { api, signal } = setup(
        Response.json(null),
        new Response(null, { status: 204 }),
        Response.json(null),
        new Response(null, { status: 204 }),
        Response.json({ ...view, roles: ['reader', 1] }),
        Response.json({ ...view, user: { id: '', displayName: '内部' } }),
        Response.json({ ...view, permissions: 'list' }),
    );
    assert.equal(await api.current(signal), null);
    assert.equal(await api.current(signal), null);
    /** 校验无效会话数据转换为通用服务错误，不向调用方暴露内部信息。 */
    const malformed = (error: unknown) =>
        isRequestFailure(error) && error.kind === 'server' && !error.message.includes('内部');
    for (let i = 0; i < 4; i++) {
        await assert.rejects(api.signIn(credentials, signal), malformed);
    }
    await assert.rejects(api.current(signal), malformed);
});

test('登录、恢复和退出不吞掉 401 或 403，也不透传响应里的敏感字段', async () => {
    /** 每次提供一份带测试输入的 401 响应，验证客户端丢弃响应正文。 */
    const unauthorized = () => Response.json({ message: credentials.password, fields: [] }, { status: 401 });
    /** 用非 JSON 响应验证拒绝访问仍按状态码分类。 */
    const forbidden = () => new Response('internal', { status: 403 });
    const { api, signal, calls } = setup(unauthorized(), unauthorized(), forbidden(), forbidden());
    /** 为各会话操作生成只接受指定错误类型和公开字段的断言。 */
    const check = (kind: 'unauthorized' | 'forbidden', status: number) => (error: unknown) => {
        assert.deepEqual(error, { kind, status, message: `HTTP ${status}` });
        return true;
    };
    await assert.rejects(api.signIn(credentials, signal), check('unauthorized', 401));
    await assert.rejects(api.current(signal), check('unauthorized', 401));
    await assert.rejects(api.current(signal), check('forbidden', 403));
    await assert.rejects(api.signOut(signal), check('forbidden', 403));
    assert.equal(calls.length, 4);
});

test('三种会话请求均传递取消信号', async () => {
    const { api, calls } = setup();
    const signal = AbortSignal.abort();
    await assert.rejects(api.signIn(credentials, signal), { kind: 'aborted' });
    await assert.rejects(api.current(signal), { kind: 'aborted' });
    await assert.rejects(api.signOut(signal), { kind: 'aborted' });
    assert.equal(calls.length, 0);
});
