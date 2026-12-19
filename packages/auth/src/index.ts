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

    function cancelScope() {
        const previous = scope;
        scope = new AbortController();
        restoring = signingIn = refreshing = undefined;
        previous.abort();
    }

    function publish(view: SessionView | null) {
        value.value = view && freezeSession(view);
        phase.value = view ? 'authenticated' : 'anonymous';
    }

    function end(reason: 'expired' | 'logout') {
        cancelScope();
        publish(null);
        events.onEnd?.(reason);
    }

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

    function retry() {
        if (phase.value === 'failed') {
            restoring = undefined;
            phase.value = 'restoring';
        }
        return restore();
    }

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
