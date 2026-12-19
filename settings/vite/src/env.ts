import { loadEnv } from 'vite';

/** 启动检查与 Vite 使用相同的环境文件、覆盖顺序和默认端口。 */
export function loadAppEnv(mode: string, root: string) {
    const env = loadEnv(mode, root);
    const port = Number(env.VITE_PORT || 3100);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`${root} 的 VITE_PORT 无效：${env.VITE_PORT}`);
    }
    return { env, port };
}
