import { computed, getCurrentInstance, shallowRef } from 'vue';

/** 在 setup 中根据属性是否传入确定受控模式；非受控模式才使用初始值并维护局部状态。 */
export function useBoundValue<T>(name: string, read: () => T | undefined, initial: T | undefined, fallback: T) {
    // Vue 会把未传入的 Boolean 属性转换为 false，不能据此判定是否受控。
    const raw = getCurrentInstance()?.vnode.props ?? {};
    const controlled = name in raw || name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`) in raw;
    if (import.meta.env.DEV && controlled && initial !== undefined) {
        console.warn(`[Prism UI] ${name} 已受控，将忽略对应的默认值`);
    }
    const local = shallowRef<T>(initial === undefined ? fallback : initial);
    const value = computed<T>(() => {
        const external = read();
        return controlled ? (external === undefined ? fallback : external) : local.value;
    });
    /** 返回值表示是否需要通知外层更新；受控模式不直接写入外部状态。 */
    function set(next: T) {
        if (Object.is(value.value, next)) {
            return false;
        }
        if (!controlled) {
            local.value = next;
        }
        return true;
    }
    return { value, set };
}
