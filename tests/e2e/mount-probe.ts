import { expect, type Page } from '@playwright/test';

type Subscribe = (listener: (...args: unknown[]) => void) => () => void;
interface MountProps {
    container: HTMLElement;
    host: {
        locale: { subscribe: Subscribe };
        navigation: { subscribe: Subscribe };
        session: { subscribe: Subscribe };
        onModulesChange: Subscribe;
        onInvalidate: Subscribe;
        runRequest: (operation: (signal: AbortSignal) => Promise<void>) => Promise<void>;
    };
}
interface Lifecycle {
    mount(props: MountProps): void;
    unmount(): void;
}

/** 仅在隔离页面观测真实注册与清理；不持有已卸载节点，也不向应用注入调试入口。 */
export function observeMounts() {
    const state = { mounts: 0, unmounts: 0, subscriptions: 0, aborted: 0, stale: 0 };
    const roots: WeakRef<Element>[] = [];
    const themes = new Set<MutationObserver>();
    const timers = new Set<number>();
    const observe = MutationObserver.prototype.observe;
    const disconnect = MutationObserver.prototype.disconnect;
    MutationObserver.prototype.observe = function (target, options) {
        if (target === document.documentElement && options?.attributeFilter?.includes('data-prism-mode')) {
            themes.add(this);
        }
        observe.call(this, target, options);
    };
    MutationObserver.prototype.disconnect = function () {
        themes.delete(this);
        disconnect.call(this);
    };
    // 只跟踪工作台和任务共享的本地午夜计时，不把宿主时钟、轮询和动画算作业务残留。
    window.setTimeout = new Proxy(window.setTimeout, {
        /** 按下一次本地午夜识别业务时钟，保留原定时器和句柄。 */
        apply(target, receiver, args) {
            const id = Reflect.apply(target, receiver, args);
            const now = new Date();
            const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
            if (Math.abs(now.getTime() + Number(args[1]) - midnight.getTime()) < 100) {
                timers.add(id);
            }
            return id;
        },
    });
    window.clearTimeout = new Proxy(window.clearTimeout, {
        /** 记录卸载时主动释放的计时器。 */
        apply(target, receiver, args) {
            timers.delete(args[0]);
            return Reflect.apply(target, receiver, args);
        },
    });

    /** 保持原订阅语义，记录成对的主动退订；过期回调仍交给原监听器以暴露异常。 */
    function track(subscribe: Subscribe) {
        return (listener: Parameters<Subscribe>[0]) => {
            let active = true;
            const release = subscribe((...args) => {
                if (!active) {
                    state.stale++;
                }
                listener(...args);
            });
            state.subscriptions++;
            return () => {
                if (active) {
                    active = false;
                    state.subscriptions--;
                }
                release();
            };
        };
    }
    // vite-plugin-qiankun 的注册表名沿用插件拼写。保留原生命周期，仅在调用边界采样。
    const registry = new Proxy<Record<string, Lifecycle>>(
        {},
        {
            /** 在每个应用注册时配对观测挂载与卸载，不改变引导和更新函数。 */
            set(target, key: string, lifecycle: Lifecycle) {
                let finish: (() => void) | undefined;
                target[key] = {
                    ...lifecycle,
                    /** 每次挂载发起一个忽略中止的受控操作，直到真实卸载后才交付，检测迟到回写。 */
                    mount(props) {
                        const { host } = props;
                        state.mounts++;
                        roots.push(new WeakRef(props.container.querySelector('#app')!));
                        void host
                            .runRequest(
                                (signal) =>
                                    new Promise<void>((resolve) => {
                                        finish = () => {
                                            if (!signal.aborted) {
                                                state.stale++;
                                            }
                                            resolve();
                                        };
                                    }),
                            )
                            .then(
                                () => state.stale++,
                                (error) => {
                                    if (error?.kind === 'aborted') {
                                        state.aborted++;
                                    } else {
                                        state.stale++;
                                    }
                                },
                            );
                        const bridge = Object.assign(Object.create(host), {
                            locale: { ...host.locale, subscribe: track(host.locale.subscribe) },
                            navigation: { ...host.navigation, subscribe: track(host.navigation.subscribe) },
                            session: { ...host.session, subscribe: track(host.session.subscribe) },
                            onModulesChange: track(host.onModulesChange),
                            onInvalidate: track(host.onInvalidate),
                        });
                        return lifecycle.mount({ ...props, host: bridge });
                    },
                    /** 不替业务代码清理资源；仅结束当前探针的受控等待。 */
                    unmount() {
                        lifecycle.unmount();
                        state.unmounts++;
                        finish?.();
                        finish = undefined;
                    },
                };
                return true;
            },
        },
    );
    Object.assign(window, {
        moudleQiankunAppLifeCycles: registry,
        prismSample: () => ({
            ...state,
            timers: timers.size,
            themes: themes.size,
            retained: roots.slice(0, state.unmounts).filter((node) => node.deref() !== undefined).length,
        }),
    });
}

/** 采样当前活跃实例的资源；生命周期中的请求只应在卸载后以取消状态结束。 */
export async function checkMount(page: Page, app: string, mounts: number) {
    const active = app ? 1 : 0;
    await expect(page.locator('#micro-container #app')).toHaveCount(active);
    await expect(page.locator('.ant-modal-wrap, .ant-modal-mask, .ant-drawer-mask')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveCSS('overflow-y', 'hidden');
    await expect
        .poll(() => page.evaluate(() => window.prismSample()))
        .toMatchObject({
            mounts,
            unmounts: mounts - active,
            aborted: mounts - active,
            stale: 0,
            subscriptions: app === 'workbench' ? 5 : active * 4,
            themes: active,
            timers: Number(app === 'workbench' || app === 'tasks'),
        });
}

declare global {
    interface Window {
        prismSample(): {
            mounts: number;
            unmounts: number;
            subscriptions: number;
            aborted: number;
            stale: number;
            timers: number;
            themes: number;
            retained: number;
        };
    }
}
