import { createClient } from '@prism/request';
import { createArchSessionApi, createSessionApi, type SessionApi } from '@prism/api';

type HttpConfig = Pick<
    ImportMetaEnv,
    | 'VITE_SESSION_MODE'
    | 'VITE_API_BASE_URL'
    | 'VITE_SESSION_SIGN_IN'
    | 'VITE_SESSION_CURRENT'
    | 'VITE_SESSION_SIGN_OUT'
>;

/** 按模式创建同源 Arch 接口或经地址校验的 HTTP 会话接口，模式不匹配或配置无效时返回 undefined。 */
export function httpSession(env: HttpConfig, origin: string): SessionApi | undefined {
    if (env.VITE_SESSION_MODE === 'arch') {
        return createArchSessionApi(createClient({ baseURL: origin }));
    }
    const base = env.VITE_API_BASE_URL?.trim();
    const signIn = env.VITE_SESSION_SIGN_IN?.trim();
    const current = env.VITE_SESSION_CURRENT?.trim();
    const signOut = env.VITE_SESSION_SIGN_OUT?.trim();
    if (env.VITE_SESSION_MODE !== 'http' || !base || !signIn || !current || !signOut) {
        return;
    }
    try {
        const url = new URL(base, origin);
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
            return;
        }
        if (![signIn, current, signOut].every((path) => /^\/?[\w-]+(?:\/[\w.-]+)*\/?$/.test(path))) {
            return;
        }
        return createSessionApi(createClient({ baseURL: url.href }), { signIn, current, signOut });
    } catch {
        return undefined;
    }
}
