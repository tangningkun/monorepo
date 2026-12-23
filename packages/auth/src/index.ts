import { computed, ref, shallowRef, watch } from 'vue';
import type { Credentials, SessionApi, SessionView } from '@prism/api';
import { isRequestFailure } from '@prism/request';
import { createPermissions, freezeSession, type PermissionSource } from './permissions';

export type { SessionView, SessionApi, Credentials } from '@prism/api';
export * from './permissions';

type Phase = 'restoring' | 'authenticated' | 'anonymous' | 'failed' | 'unconfigured';
interface SessionEvents {
    onEnd?(reason: 'expired' | 'logout'): void;
    onForbidden?(): void;
}

const aborted = { kind: 'aborted' } as const;

/** 创建会话状态与权限订阅源；调用 restore 开始恢复，销毁时用 dispose 取消当前作用域的请求。 */
export function createSession(api: SessionApi | undefined, events: SessionEvents = {}) {
    const phase = ref<Phase>(api ? 'restoring' : 'unconfigured');
    const value = shallowRef<SessionView | null>(null);
    const snapshot = computed(() => value.value);
    const source: PermissionSource = {
        current: () => snapshot.value,
        subscribe: (listener) => watch(snapshot, listener, { flush: 'sync' }),
    };
    const signingOut = ref(false);
    const logoutFailed = ref(false);
    let scope = new AbortController();
    let restoring: Promise<void> | undefined;
    let signingIn: Promise<void> | undefined;
    let refreshing: Promise<void> | undefined;
    let logout: Promise<void> | undefined;

    /** 先切换请求作用域并清除可复用的任务，再取消旧作用域中的请求。 */
    function cancelScope() {
        const previous = scope;
        scope = new AbortController();
        restoring = signingIn = refreshing = undefined;
        previous.abort();
    }

    /** 发布冻结的会话快照并更新登录状态，传入 null 时切换为匿名状态。 */
    function publish(view: SessionView | null) {
        value.value = view && freezeSession(view);
        phase.value = view ? 'authenticated' : 'anonymous';
    }

    /** 取消旧请求并清空会话，再通知宿主是登录过期还是主动退出。 */
    function end(reason: 'expired' | 'logout') {
        cancelScope();
        publish(null);
        events.onEnd?.(reason);
    }

    /** 恢复期间共用一次会话查询，未认证时转为匿名，其他错误标记为恢复失败。 */
    function restore() {
        if (!api || phase.value !== 'restoring') {
            return Promise.resolve();
        }
        const { signal } = scope;
        restoring ??= api.current(signal).then(
            (result) => {
                if (!signal.aborted) {
                    publish(result);
                }
            },
            (failure: unknown) => {
                if (!signal.aborted) {
                    if (isRequestFailure(failure) && failure.kind === 'unauthorized') {
                        publish(null);
                    } else {
                        phase.value = 'failed';
                    }
                }
            },
        );
        return restoring;
    }

    /** 仅在上次恢复失败时重建恢复任务，已有的恢复请求仍可复用。 */
    function retry() {
        if (phase.value === 'failed') {
            restoring = undefined;
            phase.value = 'restoring';
        }
        return restore();
    }

    /** 仅在匿名且没有注销请求进行时发起登录；重复提交复用首次请求，取消后不发布结果。 */
    function signIn(input: Credentials, caller?: AbortSignal): Promise<void> {
        if (signingIn) {
            return signingIn;
        }
        if (!api || phase.value !== 'anonymous' || signingOut.value || caller?.aborted) {
            return Promise.reject(aborted);
        }
        const signal = caller ? AbortSignal.any([scope.signal, caller]) : scope.signal;
        logoutFailed.value = false;
        const request = api
            .signIn(input, signal)
            .then(
                (result) => {
                    if (signal.aborted) {
                        throw aborted;
                    }
                    publish(result);
                },
                (failure: unknown) => {
                    throw signal.aborted ? aborted : failure;
                },
            )
            .finally(() => {
                if (signingIn === request) {
                    signingIn = undefined;
                }
            });
        signingIn = request;
        return request;
    }

    /** 只有受保护的业务请求触发失效。传输即使忽略取消，旧作用域也不能交付结果。 */
    async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
        if (!value.value) {
            throw aborted;
        }
        const { signal } = scope;
        try {
            const result = await operation(signal);
            if (signal.aborted) {
                throw aborted;
            }
            return result;
        } catch (failure) {
            if (signal.aborted) {
                throw aborted;
            }
            if (isRequestFailure(failure)) {
                if (failure.kind === 'unauthorized') {
                    end('expired');
                } else if (failure.kind === 'forbidden') {
                    events.onForbidden?.();
                }
            }
            throw failure;
        }
    }

    /** 合并并发的会话刷新；身份丢失或账号改变时结束会话，快照有变时取消旧请求。 */
    function refresh(): Promise<void> {
        if (!api || !value.value) {
            return Promise.resolve();
        }
        if (refreshing) {
            return refreshing;
        }
        const { signal } = scope;
        const request = run((signal) => api.current(signal))
            .then((next) => {
                if (signal.aborted) {
                    return;
                }
                if (!next || next.user.id !== value.value?.user.id) {
                    end('expired');
                    return;
                }
                const updated = freezeSession(next);
                if (JSON.stringify(updated) !== JSON.stringify(value.value)) {
                    cancelScope();
                    value.value = updated;
                }
            })
            .finally(() => {
                if (refreshing === request) {
                    refreshing = undefined;
                }
            });
        refreshing = request;
        return request;
    }

    /** 先结束本地会话再请求注销；除未认证外的注销错误仅记入 logoutFailed，不恢复登录。 */
    function signOut(): Promise<void> {
        if (logout) {
            return logout;
        }
        if (!api || (phase.value === 'anonymous' && !signingIn)) {
            return Promise.resolve();
        }
        signingOut.value = true;
        end('logout');
        logout = api
            .signOut(scope.signal)
            .catch((failure: unknown) => {
                logoutFailed.value = !isRequestFailure(failure) || failure.kind !== 'unauthorized';
            })
            .finally(() => {
                signingOut.value = false;
                logout = undefined;
            });
        return logout;
    }

    return {
        ...createPermissions(snapshot),
        source,
        phase: computed(() => phase.value),
        signingOut: computed(() => signingOut.value),
        logoutFailed: computed(() => logoutFailed.value),
        restore,
        retry,
        signIn,
        signOut,
        run,
        refresh,
        dispose: () => scope.abort(),
    };
}

export type Session = ReturnType<typeof createSession>;
