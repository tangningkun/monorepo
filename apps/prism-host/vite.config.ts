import { defineConfig, loadEnv, type ProxyOptions } from 'vite';
import { createViteConfig } from '@setting/vite';
import { reportDevHealth } from './src/modules/health';
import { manifest } from './src/modules/manifest';
import { resolveSources } from './src/modules/registry';

export default defineConfig((config) => {
    const env = loadEnv(config.mode, '.', ['VITE_', 'PRISM_ARCH_']);
    const sources = resolveSources(manifest(env));
    const base = createViteConfig(config);
    const archTarget =
        config.command === 'serve' && env.VITE_SESSION_MODE === 'arch'
            ? new URL(env.PRISM_ARCH_AUTH_TARGET || 'http://127.0.0.1:5180')
            : undefined;
    if (
        archTarget &&
        (!['http:', 'https:'].includes(archTarget.protocol) ||
            archTarget.username ||
            archTarget.password ||
            archTarget.pathname !== '/' ||
            archTarget.search ||
            archTarget.hash)
    ) {
        throw new Error('PRISM_ARCH_AUTH_TARGET 必须是没有路径或凭据的 HTTP(S) 源。');
    }
    const proxy = archTarget
        ? ({
              '^/account/(?:antiforgery|login|logout)(?:\\?|$)': { target: archTarget.origin, changeOrigin: true },
              '^/api/arch/web(?:/|\\?|$)': { target: archTarget.origin, changeOrigin: true },
          } satisfies Record<string, ProxyOptions>)
        : undefined;
    return {
        ...base,
        plugins: [
            ...(base.plugins ?? []),
            process.env.PRISM_CHECK_DEV === '1' &&
                config.mode === 'development' && {
                    name: 'prism:dev-health',
                    /** 根开发命令启动时只检查一次，单独运行宿主或浏览器回归不额外发起请求。 */
                    configureServer(server) {
                        const http = server.httpServer;
                        http?.once('listening', () => {
                            const address = http.address();
                            if (address && typeof address !== 'string') {
                                void reportDevHealth(address.port, sources, 10_000);
                            }
                        });
                    },
                },
        ],
        // 浏览器回归同时运行两种会话模式，避免两个开发进程重写同一个依赖缓存。
        cacheDir: config.mode === 'e2e-arch' ? 'node_modules/.vite-e2e-arch' : base.cacheDir,
        server: proxy ? { ...base.server, host: 'localhost', proxy } : base.server,
        preview: proxy ? { ...base.preview, host: 'localhost', proxy } : base.preview,
        define: { __MICRO_SOURCES__: JSON.stringify(sources) },
    };
});
