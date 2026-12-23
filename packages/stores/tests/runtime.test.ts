import assert from 'node:assert/strict';
import test from 'node:test';
import { createRenderer, ref, type Component } from 'vue';
import { defineStore, installStores, persistedRef } from '../src';

/** 仅运行组件挂载和卸载生命周期，不向浏览器写入节点或属性。 */
const noop = () => {};
const { createApp } = createRenderer({
    createElement: () => ({}),
    createText: () => ({}),
    createComment: () => ({}),
    insert: noop,
    remove: noop,
    setText: noop,
    setElementText: noop,
    patchProp: noop,
    parentNode: () => null,
    nextSibling: () => null,
});

/** 为每次挂载创建独立应用，未指定根组件时仅验证 Store 生命周期。 */
function createTestApp(root: Component = { render: () => null }) {
    return createApp(root);
}

test('每次挂载独立注入 Pinia，账号重置不会影响其他应用或设备偏好', () => {
    const useAccountStore = defineStore(
        'account',
        () => {
            const selection = ref('');
            return { selection, $reset: () => (selection.value = '') };
        },
        { resetOnAccountChange: true },
    );
    const useDeviceStore = defineStore('device', { state: () => ({ fontSize: 14 }) });
    const root = {
        /** 从当前应用注入的 Pinia 写入选择，验证不同挂载互不干扰。 */
        setup() {
            useAccountStore().selection = 'mine';
            return () => null;
        },
    };
    const first = createTestApp(root);
    const firstStores = installStores(first);
    const second = createTestApp(root);
    const secondStores = installStores(second);
    first.mount({});
    second.mount({});
    const firstAccount = useAccountStore(firstStores.pinia);
    const secondAccount = useAccountStore(secondStores.pinia);
    const firstDevice = useDeviceStore(firstStores.pinia);
    assert.equal(firstAccount.selection, 'mine');
    assert.equal(secondAccount.selection, 'mine');
    firstDevice.fontSize = 16;
    firstStores.resetAccount();
    assert.equal(firstAccount.selection, '');
    assert.equal(firstDevice.fontSize, 16);
    assert.equal(secondAccount.selection, 'mine');
    second.unmount();
    first.unmount();
});

test('仅持久化已声明字段，应用卸载停止写入，重挂载校验缓存而不覆盖旧值', (t) => {
    const cache = new Map([['font', '16']]);
    /** 多次挂载共享同一份内存缓存，用于观察持久化订阅何时停止写入。 */
    const storage = () => ({
        getItem: (key: string) => cache.get(key) ?? null,
        setItem: (key: string, value: string) => cache.set(key, value),
    });
    const useStore = defineStore('view', () => {
        const font = persistedRef<number>(14, {
            key: 'font',
            storage,
            parse: (raw) => (['14', '16', '18'].includes(raw) ? Number(raw) : undefined),
        });
        const isOpen = ref(false);
        return { font, isOpen };
    });
    const app = createTestApp();
    const stores = installStores(app);
    app.mount({});
    const view = useStore(stores.pinia);
    assert.equal(view.font, 16);
    view.isOpen = true;
    view.font = 18;
    assert.deepEqual([...cache], [['font', '18']]);
    app.unmount();
    view.font = 14;
    assert.equal(cache.get('font'), '18');
    stores.dispose();

    const warn = t.mock.method(console, 'warn', () => {});
    cache.set('font', 'invalid');
    const remount = createTestApp();
    const remounted = installStores(remount);
    const fresh = useStore(remounted.pinia);
    assert.equal(fresh.font, 14);
    assert.equal(fresh.isOpen, false);
    assert.equal(cache.get('font'), 'invalid');
    assert.equal(warn.mock.callCount(), 1);
    remounted.dispose();
});
