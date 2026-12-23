import type { Client, RequestFailure } from '@prism/request';

export interface Credentials {
    username: string;
    password: string;
}

export interface SessionView {
    readonly user: { readonly id: string; readonly displayName: string };
    readonly roles: readonly string[];
    readonly permissions: readonly string[];
}

export interface SessionApi {
    signIn(input: Credentials, signal: AbortSignal): Promise<SessionView>;
    current(signal: AbortSignal): Promise<SessionView | null>;
    signOut(signal: AbortSignal): Promise<void>;
}

/** 读取会话或用户字段前，先确认响应值是非 null 的对象。 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

/** 判断会话字段是否为至少含一个非空白字符的字符串。 */
function isText(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

/** 校验角色或权限编码列表，允许空数组但不允许空白编码。 */
function isCodes(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(isText);
}

/** 校验并复制会话中的用户、角色和权限，响应结构不符时抛出服务端错误。 */
export function sessionView(value: unknown): SessionView {
    if (
        !isRecord(value) ||
        !isRecord(value.user) ||
        !isText(value.user.id) ||
        !isText(value.user.displayName) ||
        !isCodes(value.roles) ||
        !isCodes(value.permissions)
    ) {
        throw {
            kind: 'server',
            status: value === undefined ? 204 : 200,
            message: 'Invalid session response',
        } satisfies RequestFailure;
    }
    return {
        user: { id: value.user.id, displayName: value.user.displayName },
        roles: [...value.roles],
        permissions: [...value.permissions],
    };
}

/** 按给定路径创建会话接口，所有请求均携带浏览器凭据并接受取消信号。 */
export function createSessionApi(
    client: Client,
    paths: { signIn: string; current: string; signOut: string },
): SessionApi {
    return {
        /** 提交用户名和密码，直接从登录响应中解析会话。 */
        async signIn({ username, password }, signal) {
            const data = await client.request<unknown>(paths.signIn, {
                method: 'POST',
                credentials: 'include',
                body: { username, password },
                signal,
            });
            return sessionView(data);
        },
        /** 查询当前会话，响应为 null 或无内容时返回 null。 */
        async current(signal) {
            const data = await client.request<unknown>(paths.current, {
                method: 'GET',
                credentials: 'include',
                signal,
            });
            return data === null || data === undefined ? null : sessionView(data);
        },
        /** 等待服务端注销请求完成，不在接口层清理本地会话。 */
        async signOut(signal) {
            await client.request<void>(paths.signOut, { method: 'POST', credentials: 'include', signal });
        },
    };
}
