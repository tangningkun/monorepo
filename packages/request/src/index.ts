type FieldError = { field: string; code?: string; message: string };

export type RequestFailure =
    | { kind: 'aborted' | 'timeout' | 'network' }
    | { kind: 'unauthorized' | 'forbidden' | 'server'; status: number; message: string }
    | { kind: 'validation'; fields: FieldError[] };

export interface ClientOptions {
    baseURL: string;
    transport?: typeof fetch;
    timeoutMs?: number;
}

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
    method?: string;
    query?: Record<string, QueryValue | readonly QueryValue[]>;
    headers?: HeadersInit;
    credentials?: RequestCredentials;
    /** FormData 和 Blob 直接发送，其余值按 JSON 编码。 */
    body?: unknown;
    responseType?: 'json' | 'blob';
    signal?: AbortSignal;
    /** 覆盖客户端超时（默认 15 秒），0 表示不设超时。 */
    timeoutMs?: number;
    /** 仅 GET、HEAD 取消同一客户端中相同键的在途读取。 */
    latestKey?: string;
}

export interface Client {
    request<T>(path: string, options?: RequestOptions): Promise<T>;
}

/** 排除 null 和非对象值，便于继续校验未知错误的字段。 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

/** 检查字段错误列表非空且每项均包含字段名、消息及可选的字符串错误码。 */
function isFields(value: unknown): value is FieldError[] {
    return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every(
            (item) =>
                isRecord(item) &&
                typeof item.field === 'string' &&
                typeof item.message === 'string' &&
                (item.code === undefined || typeof item.code === 'string'),
        )
    );
}

/** 按 kind 校验对应的错误字段，将捕获的未知异常收窄为请求层错误。 */
export function isRequestFailure(value: unknown): value is RequestFailure {
    if (!isRecord(value)) {
        return false;
    }
    switch (value.kind) {
        case 'aborted':
        case 'timeout':
        case 'network':
            return true;
        case 'unauthorized':
        case 'forbidden':
        case 'server':
            return Number.isInteger(value.status) && typeof value.message === 'string';
        case 'validation':
            return isFields(value.fields);
        default:
            return false;
    }
}

/** 异步取消不再读取的响应流，忽略取消失败以保留原请求结果。 */
function discardBody(response: Response) {
    void response.body?.cancel().catch(() => {});
}

/** 从 400、409、422 响应中提取两种格式的字段错误，无法提取时按 HTTP 状态归类。 */
async function httpFailure(response: Response): Promise<RequestFailure> {
    const { status } = response;
    if (status === 400 || status === 409 || status === 422) {
        const data: unknown = await response.json().catch(() => null);
        if (isRecord(data) && isFields(data.fields)) {
            return {
                kind: 'validation',
                fields: data.fields.map(({ field, code, message }) =>
                    code === undefined ? { field, message } : { field, code, message },
                ),
            };
        }
        if (isRecord(data) && Array.isArray(data.validationErrors)) {
            const fields = data.validationErrors.flatMap((item: unknown) =>
                isRecord(item) && typeof item.memberPath === 'string' && typeof item.message === 'string'
                    ? [{ field: item.memberPath, message: item.message }]
                    : [],
            );
            if (fields.length) {
                return { kind: 'validation', fields };
            }
        }
    } else {
        discardBody(response);
    }
    const kind = status === 401 ? 'unauthorized' : status === 403 ? 'forbidden' : 'server';
    return { kind, status, message: `HTTP ${status}` };
}

/** 拼接请求地址并在锚点前追加查询参数，数组使用重复键，跳过 null 和 undefined。 */
function requestURL(baseURL: string, path: string, query: RequestOptions['query']) {
    const url = `${baseURL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
        for (const item of Array.isArray(value) ? value : [value]) {
            if (item !== undefined && item !== null) {
                params.append(key, String(item));
            }
        }
    }
    const search = params.toString();
    if (!search) {
        return url;
    }
    const [beforeHash] = url.split('#', 1);
    return `${beforeHash}${beforeHash.includes('?') ? '&' : '?'}${search}${url.slice(beforeHash.length)}`;
}

/** 原样发送 Blob 和 FormData，后者移除 Content-Type 让浏览器生成边界；其余已定义的值按 JSON 编码。 */
function encodeBody(body: unknown, headers: Headers) {
    if (body instanceof FormData) {
        headers.delete('Content-Type');
        return body;
    }
    if (body === undefined || body instanceof Blob) {
        return body;
    }
    if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    return JSON.stringify(body);
}

/** 按基址、传输实现和默认超时创建客户端，不同实例的同键读取互不取消。 */
export function createClient({ baseURL, transport = fetch, timeoutMs = 15_000 }: ClientOptions): Client {
    const reads = new Map<string, () => void>();

    /** 发送请求并按需读取 JSON 或 Blob，HEAD、204 和 205 响应不读取正文。 */
    async function send(path: string, method: string, options: RequestOptions, signal: AbortSignal): Promise<unknown> {
        let response: Response;
        try {
            const headers = new Headers(options.headers);
            response = await transport(requestURL(baseURL, path, options.query), {
                method,
                credentials: options.credentials,
                headers,
                body: encodeBody(options.body, headers),
                signal,
            });
        } catch {
            throw { kind: 'network' } satisfies RequestFailure;
        }
        if (signal.aborted) {
            discardBody(response);
            return;
        }
        if (!response.ok) {
            throw await httpFailure(response);
        }
        if (method === 'HEAD' || response.status === 204 || response.status === 205) {
            return;
        }
        let text: string;
        try {
            if (options.responseType === 'blob') {
                return await response.blob();
            }
            text = await response.text();
        } catch {
            throw { kind: 'network' } satisfies RequestFailure;
        }
        try {
            return text.trim() ? JSON.parse(text) : undefined;
        } catch {
            throw {
                kind: 'server',
                status: response.status,
                message: 'Invalid JSON response',
            } satisfies RequestFailure;
        }
    }

    /** 将外部取消和超时绑定到本次请求；仅 GET、HEAD 会按 latestKey 取消同键的在途读取。 */
    function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
        const { signal, timeoutMs: delay = timeoutMs } = options;
        if (signal?.aborted) {
            return Promise.reject({ kind: 'aborted' } satisfies RequestFailure);
        }
        const method = options.method?.toUpperCase() ?? 'GET';
        const key = method === 'GET' || method === 'HEAD' ? options.latestKey : undefined;
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        let abort: () => void;
        return new Promise<T>((resolve, reject) => {
            /** 先以取消或超时错误结束调用方的等待，再中止可能忽略取消信号的传输。 */
            const cancel = (kind: 'aborted' | 'timeout') => {
                reject({ kind } satisfies RequestFailure);
                controller.abort();
            };
            abort = () => cancel('aborted');
            signal?.addEventListener('abort', abort, { once: true });
            if (delay > 0) {
                timer = setTimeout(() => cancel('timeout'), delay);
            }
            if (key !== undefined) {
                const previous = reads.get(key);
                reads.set(key, abort);
                previous?.();
            }
            send(path, method, options, controller.signal).then((result) => resolve(result as T), reject);
        }).finally(() => {
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            if (key !== undefined && reads.get(key) === abort) {
                reads.delete(key);
            }
        });
    }

    return { request };
}
