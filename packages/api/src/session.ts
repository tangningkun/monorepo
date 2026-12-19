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

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isText(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

function isCodes(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(isText);
}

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

export function createSessionApi(
    client: Client,
    paths: { signIn: string; current: string; signOut: string },
): SessionApi {
    return {
        async signIn({ username, password }, signal) {
            const data = await client.request<unknown>(paths.signIn, {
                method: 'POST',
                credentials: 'include',
                body: { username, password },
                signal,
            });
            return sessionView(data);
        },
        async current(signal) {
            const data = await client.request<unknown>(paths.current, {
                method: 'GET',
                credentials: 'include',
                signal,
            });
            return data === null || data === undefined ? null : sessionView(data);
        },
        async signOut(signal) {
            await client.request<void>(paths.signOut, { method: 'POST', credentials: 'include', signal });
        },
    };
}
