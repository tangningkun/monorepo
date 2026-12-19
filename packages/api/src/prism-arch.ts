import type { Client, RequestFailure } from '@prism/request';
import { sessionView, type SessionApi } from './session';

export const archIdentityPermission = 'Arch.Identity.Manage';
const systemUsersPage = 'prism-system:users';
const webPath = '/api/arch/web';
const cookie = { credentials: 'same-origin' } as const;

async function antiforgeryHeaders(client: Client, signal: AbortSignal) {
    const data = await client.request<{ requestToken?: string }>('/account/antiforgery', { ...cookie, signal });
    if (typeof data?.requestToken !== 'string' || !data.requestToken) {
        throw { kind: 'server', status: 200, message: 'Invalid antiforgery response' } satisfies RequestFailure;
    }
    return { 'X-CSRF-TOKEN': data.requestToken };
}

export function createArchSessionApi(client: Client): SessionApi {
    async function current(signal: AbortSignal) {
        const view = sessionView(await client.request<unknown>(`${webPath}/session`, { ...cookie, signal }));
        const permissions = view.permissions.includes(archIdentityPermission)
            ? [...view.permissions, systemUsersPage]
            : view.permissions;
        return { ...view, permissions };
    }

    return {
        current,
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

export function createArchUsersApi(client: Client) {
    return {
        list(skip: number, take: number, signal: AbortSignal) {
            return client.request<{ items: ArchUser[]; hasMore: boolean }>(`${webPath}/users`, {
                ...cookie,
                query: { skip, take },
                signal,
            });
        },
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
