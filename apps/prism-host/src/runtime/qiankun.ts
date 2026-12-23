import type { MicroApp } from 'qiankun';
import { watch } from 'vue';
import type { Router } from 'vue-router';
import type { HostBridge } from '@prism/micro';
import type { LocaleBridge } from '@prism/ui';
import { currentTarget, modules } from '@/modules';
import { matchesPath, type MicroModule } from '@/modules/registry';
import { session } from '@/session';
import { createNavigation } from '@/router/navigation';
import type { useMicroAppStore } from '@/stores/micro-app';
import { createMountScope } from './mount-scope';

type MicroAppStore = ReturnType<typeof useMicroAppStore>;
const invalidations = new Map<string, (path: string) => void>();
let started = false;

/** 内置页重建路由视图；微应用只通知当前已挂载的实例。 */
export function invalidatePage(path: string, microApps: MicroAppStore) {
    const owner = modules.value.find((item) => matchesPath(item.basePath, path));
    if (owner?.kind === 'host') {
        microApps.revisePage(path);
    } else if (owner) {
        invalidations.get(owner.name)?.(path);
    }
}

/** 为当前挂载构造宿主桥，过期实例不能继续导航、发起业务请求或通知。 */
function createHost(
    router: Router,
    locale: LocaleBridge,
    module: MicroModule,
    isActive: () => boolean,
    notify: HostBridge['notify'],
    scope: ReturnType<typeof createMountScope>,
): HostBridge {
    const navigation = module.hasCatalog ? createNavigation(router, module, isActive) : undefined;
    return {
        /** 仅向活跃实例公开已授权的在线模块。 */
        get modules() {
            return isActive() ? modules.value : [];
        },
        locale: {
            current: locale.current,
            subscribe: (listener) => scope.subscribe(() => locale.subscribe(listener)),
        },
        session: Object.freeze({
            /** 旧实例切出后不再读取当前账号。 */
            current: () => (isActive() ? session.source.current() : null),
            /** 订阅身份变化并返回退订函数，失效后只传递空身份。 */
            subscribe: (listener: Parameters<typeof session.source.subscribe>[0]) =>
                scope.subscribe(() => session.source.subscribe((value) => listener(isActive() ? value : null))),
        }),
        /** 请求由宿主会话执行，已切出的实例按取消处理。 */
        runRequest(operation) {
            if (!isActive()) {
                return Promise.reject({ kind: 'aborted' });
            }
            return session.run((signal) => scope.run(operation, signal));
        },
        navigation: navigation && {
            ...navigation,
            subscribe: (listener) => scope.subscribe(() => navigation.subscribe(listener)),
        },
        /** 将在线目录变化传给子应用，返回卸载时使用的停止函数。 */
        onModulesChange(listener) {
            return scope.subscribe(() => watch(modules, (online) => listener(isActive() ? online : [])));
        },
        /** 登记当前模块的单页缓存失效回调，退订时只移除本次登记。 */
        onInvalidate(listener) {
            return scope.subscribe(() => {
                invalidations.set(module.name, listener);
                return () => {
                    if (invalidations.get(module.name) === listener) {
                        invalidations.delete(module.name);
                    }
                };
            });
        },
        /** 按注册名跳往在线模块的默认页，不接收任意 URL。 */
        openModule(name) {
            const target = modules.value.find((item) => item.name === name);
            if (target && isActive()) {
                void router.push(target.path);
            }
        },
        /** 切换完成后丢弃旧模块迟到的提示。 */
        notify(message) {
            if (isActive()) {
                notify(message);
            }
        },
    };
}

/** 挂载随已确认的在线模块变化，而不是随每次 URL 或探测结果变化。 */
export function startMicroApps(
    router: Router,
    locale: LocaleBridge,
    { status }: MicroAppStore,
    notify: HostBridge['notify'],
) {
    const outlet = document.getElementById('micro-container')!;
    let active: { module: MicroModule; app: MicroApp; revision: number } | undefined;
    let target: MicroModule | undefined;
    let scope: ReturnType<typeof createMountScope> | undefined;
    let revision = 0;
    let queue = Promise.resolve();

    /** 串行卸载失效实例，仅为最新确认的目标创建挂载点并发布加载状态。 */
    async function reconcile() {
        if (active && active.revision !== revision) {
            const { module, app } = active;
            active = undefined;
            try {
                await app.unmount();
            } catch (error) {
                console.error(error);
            } finally {
                status.delete(module.name);
                outlet.replaceChildren();
            }
        }
        // 卸载期间可能已多次切换，只为最后确认的目标创建实例。
        if (!target || active) {
            return;
        }
        const module = target;
        const mounting = revision;
        /** 同时核对挂载版本和当前路由，拦截异步切换后的旧实例回调。 */
        const isActive = () => mounting === revision && currentTarget(router.currentRoute.value) === module;
        const { name, entry, basePath } = module;
        status.set(name, 'loading');
        try {
            const { start, loadMicroApp } = await import('qiankun');
            // 下载运行时期间可能已离开、退出或撤权，不为失效目标启动运行时或请求远端入口。
            if (!isActive()) {
                return;
            }
            if (!started) {
                start({ prefetch: false, sandbox: { experimentalStyleIsolation: true } });
                started = true;
            }
            // 先创建独立挂载点再接入稳定外壳，避免旧容器缓存的失败生命周期阻塞恢复。
            const container = document.createElement('div');
            scope = createMountScope();
            const app = loadMicroApp({
                name,
                entry,
                container,
                props: { basePath, host: createHost(router, locale, module, isActive, notify, scope) },
            });
            outlet.replaceChildren(container);
            await app.mountPromise;
            active = { module, app, revision: mounting };
            if (isActive()) {
                status.set(name, 'ready');
            }
        } catch (error) {
            outlet.replaceChildren();
            scope?.dispose();
            scope = undefined;
            if (isActive()) {
                status.set(name, 'error');
            } else {
                status.delete(name);
            }
            console.error(error);
        }
    }

    /** 让旧桥立即失效并排队切换；未传目标时仅卸载。 */
    function schedule(module?: MicroModule) {
        if (target) {
            status.delete(target.name);
        }
        revision++;
        target = module;
        const previous = scope;
        scope = undefined;
        previous?.dispose();
        queue = queue.then(reconcile);
    }
    const stop = watch(
        () => {
            const module = currentTarget(router.currentRoute.value);
            return module?.kind === 'micro' ? module : undefined;
        },
        schedule,
        { immediate: true, flush: 'sync' },
    );
    return () => {
        stop();
        schedule();
    };
}
