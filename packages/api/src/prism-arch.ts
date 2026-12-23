import type { Client, RequestFailure } from '@prism/request';
import { sessionView, type SessionApi } from './session';

export const archIdentityPermission = 'Arch.Identity.Manage';
const systemUsersPage = 'prism-system:users';
const webPath = '/api/arch/web';
const cookie = { credentials: 'same-origin' } as const;

/** 获取同源写请求所需的防伪请求头，令牌缺失或为空时抛出服务端错误。 */
async function antiforgeryHeaders(client: Client, signal: AbortSignal) {
    const data = await client.request<{ requestToken?: string }>('/account/antiforgery', { ...cookie, signal });
    if (typeof data?.requestToken !== 'string' || !data.requestToken) {
        throw { kind: 'server', status: 200, message: 'Invalid antiforgery response' } satisfies RequestFailure;
    }
    return { 'X-CSRF-TOKEN': data.requestToken };
}

/** 将 Arch 的同源 Cookie 登录、登出和会话查询适配为统一会话接口。 */
export function createArchSessionApi(client: Client): SessionApi {
    /** 校验当前会话，并为拥有身份管理权限的用户补充用户管理页权限。 */
    async function current(signal: AbortSignal) {
        const view = sessionView(await client.request<unknown>(`${webPath}/session`, { ...cookie, signal }));
        const permissions = view.permissions.includes(archIdentityPermission)
            ? [...view.permissions, systemUsersPage]
            : view.permissions;
        return { ...view, permissions };
    }

    return {
        current,
        /** 提交凭据后再查询新会话，获取令牌、登录和查询共用同一取消信号。 */
        async signIn({ username, password }, signal) {
            const headers = await antiforgeryHeaders(client, signal);
            await client.request<void>('/account/login', {
                ...cookie,
                method: 'POST',
                headers,
                body: { userName: username, password },
                signal,
            });
            return current(signal);
        },
        /** 获取防伪令牌后请求 Arch 注销当前会话。 */
        async signOut(signal) {
            const headers = await antiforgeryHeaders(client, signal);
            await client.request<void>('/account/logout', { ...cookie, method: 'POST', headers, signal });
        },
    };
}

export interface ArchUser {
    id: string;
    tenantId: string | null;
    userName: string | null;
    email: string | null;
    isActive: boolean;
}

export interface ArchUserDraft {
    userName: string;
    password: string;
    displayName: string;
    email: string;
}

export interface ArchUserUpdate {
    userName: string;
    email: string;
    isActive: boolean;
}

/** 创建 Arch 用户管理接口，新增和修改前均先获取防伪令牌。 */
export function createArchUsersApi(client: Client) {
    return {
        /** 按偏移量和条数查询用户，返回本页数据及是否还有下一页。 */
        list(skip: number, take: number, signal: AbortSignal) {
            return client.request<{ items: ArchUser[]; hasMore: boolean }>(`${webPath}/users`, {
                ...cookie,
                query: { skip, take },
                signal,
            });
        },
        /** 创建用户并返回新 ID；空白显示名和邮箱按 null 提交，密码保留原文。 */
        async create({ userName, password, displayName, email }: ArchUserDraft, signal: AbortSignal) {
            const headers = await antiforgeryHeaders(client, signal);
            return client.request<{ id: string }>(`${webPath}/users`, {
                ...cookie,
                method: 'POST',
                headers,
                body: {
                    userName: userName.trim(),
                    password,
                    displayName: displayName.trim() || null,
                    email: email.trim() || null,
                },
                signal,
            });
        },
        /** 按原用户 ID 更新账号，同时提交用户名、邮箱和启用状态的原值与新值。 */
        async update(original: ArchUser, changes: ArchUserUpdate, signal: AbortSignal) {
            const headers = await antiforgeryHeaders(client, signal);
            return client.request<void>(`${webPath}/users/${encodeURIComponent(original.id)}`, {
                ...cookie,
                method: 'PUT',
                headers,
                body: {
                    original: { userName: original.userName, email: original.email, isActive: original.isActive },
                    changes: {
                        userName: changes.userName.trim(),
                        email: changes.email.trim() || null,
                        isActive: changes.isActive,
                    },
                },
                signal,
            });
        },
    };
}
