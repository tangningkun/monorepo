import { DISCOVERY_TIMEOUT_MS, probeRegistration, type ProbeReport } from './probe';
import type { Source } from './registry';

const labels = {
    online: '就绪',
    network: '服务不可达',
    timeout: '请求超时',
    http: 'HTTP 错误',
    mime: '清单不是 JSON 响应',
    json: 'JSON 无效',
    protocol: '协议版本或名称不匹配',
    registration: '注册信息或目录无效',
    html: '宿主 HTML 或挂载点无效',
} satisfies Record<ProbeReport['state'] | 'html', string>;

/** 检查宿主页的真实挂载点，避免把占用端口的其他 HTTP 服务当作已就绪。 */
async function probeHost(entry: string, signal: AbortSignal) {
    const start = performance.now();
    let httpStatus: number | undefined;
    let state: keyof typeof labels;
    try {
        const response = await fetch(entry, { signal, cache: 'no-store' });
        httpStatus = response.status;
        if (!response.ok) {
            state = 'http';
        } else {
            const html = await response.text();
            state =
                /^text\/html\b/i.test(response.headers.get('content-type') ?? '') && /<div\s+id=["']app["']/.test(html)
                    ? 'online'
                    : 'html';
        }
    } catch {
        state = signal.aborted ? 'timeout' : 'network';
    }
    return { state, elapsedMs: Math.round(performance.now() - start), httpStatus };
}

/** 从宿主端口与启用来源检查开发服务；冷启动只重试尚未就绪的入口，不阻塞 Vite。 */
export async function checkDevServices(port: number, sources: readonly Source[], waitMs = 0) {
    const targets = [
        { name: 'prism-host', entry: `http://localhost:${port}/`, source: undefined },
        ...sources.map((source) => ({ name: source.name, entry: source.entry, source })),
    ];
    const deadline = performance.now() + waitMs;
    return Promise.all(
        targets.map(async ({ name, entry, source }) => {
            for (;;) {
                const signal = AbortSignal.timeout(DISCOVERY_TIMEOUT_MS);
                const report = source
                    ? (await probeRegistration(source, signal)).report
                    : await probeHost(entry, signal);
                const { state, elapsedMs, httpStatus } = report;
                const ready = state === 'online';
                if (ready || performance.now() >= deadline || (state !== 'network' && state !== 'timeout')) {
                    const status = httpStatus ? ` HTTP ${httpStatus}` : '';
                    return { ready, message: `${name} ${entry} · ${labels[state]}${status} · ${elapsedMs} ms` };
                }
                await new Promise((resolve) => setTimeout(resolve, 300));
            }
        }),
    );
}

/** 输出只读诊断结果；手动检查据此设置退出码，自动检查失败不停止健康应用。 */
export async function reportDevHealth(port: number, sources: readonly Source[], waitMs = 0) {
    const results = await checkDevServices(port, sources, waitMs);
    for (const { ready, message } of results) {
        if (ready) {
            console.log(message);
        } else {
            console.warn(message);
        }
    }
    if (results.some(({ ready }) => !ready)) {
        console.warn('请核对开发服务、VITE_PORT 和宿主入口配置，修复后执行 pnpm check:dev。');
        return false;
    }
    return true;
}
