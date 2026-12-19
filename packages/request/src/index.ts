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

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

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

function discardBody(response: Response) {
    void response.body?.cancel().catch(() => {});
}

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

export function createClient({ baseURL, transport = fetch, timeoutMs = 15_000 }: ClientOptions): Client {
    const reads = new Map<string, () => void>();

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
            // 先结束调用方的等待，再通知传输层；传输实现或响应流可能不响应取消。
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
