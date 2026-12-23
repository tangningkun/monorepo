import { createPinia, disposePinia } from 'pinia';
import { onScopeDispose, type App } from 'vue';

export { defineStore, storeToRefs, type Pinia } from 'pinia';
export { persistedRef } from './persistence';

declare module 'pinia' {
    interface DefineStoreOptionsBase<S extends StateTree, Store> {
        /** 账号归属变化时调用 $reset，Setup Store 需自行实现该方法。 */
        resetOnAccountChange?: boolean;
    }
}

/** 每个 Vue 应用独占一个实例；不通过全局 activePinia 查找待重置的 Store。 */
export function installStores(app: App) {
    const pinia = createPinia();
    const resets = new Set<() => void>();
    let disposed = false;

    pinia.use(({ store, options }) => {
        if (!options.resetOnAccountChange) {
            return;
        }
        /** 保留当前 Store 的调用上下文，作用域销毁时按同一函数引用移除重置任务。 */
        const reset = () => store.$reset();
        resets.add(reset);
        onScopeDispose(() => resets.delete(reset));
    });
    app.use(pinia);

    /** 账号切换时仅重置本应用中声明了 resetOnAccountChange 的存活 Store。 */
    function resetAccount() {
        resets.forEach((reset) => reset());
    }

    /** 释放本应用的 Pinia，手动清理后再卸载应用不会重复释放。 */
    function dispose() {
        if (disposed) {
            return;
        }
        disposed = true;
        disposePinia(pinia);
    }

    app.onUnmount(dispose);
    return { pinia, resetAccount, dispose };
}
