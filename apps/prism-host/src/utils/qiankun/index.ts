import { loadMicroApp, start, type MicroApp } from 'qiankun';
import { watch } from 'vue';
import type { Router } from 'vue-router';
import type { HostBridge } from '@prism/micro';
import type { LocaleBridge } from '@prism/ui';
import { currentTarget, modules } from '@/modules';
import { matchesPath, type MicroModule } from '@/modules/registry';
import { session } from '@/session';
import { createNavigation } from '@/router/navigation';
import type { useMicroAppStore } from '@/stores/micro-app';

type MicroAppStore = ReturnType<typeof useMicroAppStore>;
const invalidations = new Map<string, (path: string) => void>();

/** 内置页重建路由视图；微应用只通知当前已挂载的实例。 */
export function invalidatePage(path: string, microApps: MicroAppStore) {
    const owner = modules.value.find((item) => matchesPath(item.basePath, path));
    if (owner?.kind === 'host') {
        microApps.revisePage(path);
    } else if (owner) {
        invalidations.get(owner.name)?.(path);
    }
}

function createHost(
    router: Router,
    locale: LocaleBridge,
    module: MicroModule,
    isActive: () => boolean,
    notify: HostBridge['notify'],
): HostBridge {
    return {
        get modules() {
            return isActive() ? modules.value : [];
        },
        locale,
        session: Object.freeze({
            current: () => (isActive() ? session.source.current() : null),
            subscribe: (listener: Parameters<typeof session.source.subscribe>[0]) =>
                session.source.subscribe((value) => listener(isActive() ? value : null)),
        }),
        runRequest(operation) {
            if (!isActive()) {
                return Promise.reject({ kind: 'aborted' });
            }
            return session.run(operation);
        },
        navigation: module.hasCatalog ? createNavigation(router, module, isActive) : undefined,
        onModulesChange(listener) {
            return watch(modules, (online) => listener(isActive() ? online : []));
        },
        onInvalidate(listener) {
            invalidations.set(module.name, listener);
            return () => invalidations.delete(module.name);
        },
        openModule(name) {
            const target = modules.value.find((item) => item.name === name);
            if (target && isActive()) {
                void router.push(target.path);
            }
        },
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
    start({ prefetch: false, sandbox: { experimentalStyleIsolation: true } });
    const outlet = document.getElementById('micro-container')!;
    let active: { module: MicroModule; app: MicroApp; revision: number } | undefined;
    let target: MicroModule | undefined;
    let revision = 0;
    let queue = Promise.resolve();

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
                invalidations.delete(module.name);
                outlet.replaceChildren();
            }
        }
        // 卸载期间可能已多次切换，只为最后确认的目标创建实例。
        if (!target || active) {
            return;
        }
        const module = target;
        const mounting = revision;
        const isActive = () => mounting === revision && currentTarget(router.currentRoute.value) === module;
        const { name, entry, basePath } = module;
        status.set(name, 'loading');
        try {
            // 先创建独立挂载点再接入稳定外壳，避免旧容器缓存的失败生命周期阻塞恢复。
            const container = document.createElement('div');
            const app = loadMicroApp({
                name,
                entry,
                container,
                props: { basePath, host: createHost(router, locale, module, isActive, notify) },
            });
            outlet.replaceChildren(container);
            await app.mountPromise;
            active = { module, app, revision: mounting };
            if (isActive()) {
                status.set(name, 'ready');
            }
        } catch (error) {
            outlet.replaceChildren();
            invalidations.delete(name);
            if (isActive()) {
                status.set(name, 'error');
            } else {
                status.delete(name);
            }
            console.error(error);
        }
    }

    function schedule(module?: MicroModule) {
        if (target) {
            status.delete(target.name);
        }
        revision++;
        target = module;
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
