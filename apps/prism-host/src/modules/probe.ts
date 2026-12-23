import { parseRegistration, RegistrationProtocolError, type MicroModule, type Source } from './registry';

export const DISCOVERY_TIMEOUT_MS = 2500;
export interface ProbeReport {
    state: 'online' | 'network' | 'timeout' | 'http' | 'mime' | 'json' | 'protocol' | 'registration';
    elapsedMs: number;
    httpStatus?: number;
    version?: number;
}

/** 供浏览器发现和开发启动检查共用。仅探测可信来源的清单，不执行脚本或保留响应正文。 */
export async function probeRegistration(source: Source, signal: AbortSignal, request = fetch) {
    const start = performance.now();
    let httpStatus: number | undefined;
    let version: number | undefined;
    /** 耗时覆盖下载和校验；仅成功时将注册记录交给目录。 */
    function result(state: ProbeReport['state'], module?: MicroModule) {
        const report: ProbeReport = { state, elapsedMs: Math.round(performance.now() - start), httpStatus, version };
        return { report, module };
    }
    try {
        const response = await request(new URL('prism.manifest.json', source.entry), { signal, cache: 'no-store' });
        signal.throwIfAborted();
        httpStatus = response.status;
        if (!response.ok) {
            return result('http');
        }
        if (!/^application\/json\s*(?:;|$)/i.test(response.headers.get('content-type') ?? '')) {
            return result('mime');
        }
        const data: unknown = await response.json();
        signal.throwIfAborted();
        if (
            data &&
            typeof data === 'object' &&
            'version' in data &&
            typeof data.version === 'number' &&
            Number.isSafeInteger(data.version)
        ) {
            version = data.version;
        }
        try {
            return result('online', parseRegistration(source, data));
        } catch (error) {
            return result(error instanceof RegistrationProtocolError ? 'protocol' : 'registration');
        }
    } catch (error) {
        return result(signal.aborted ? 'timeout' : error instanceof SyntaxError ? 'json' : 'network');
    }
}
