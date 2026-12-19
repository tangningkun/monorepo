import { computed, getCurrentInstance, shallowRef, type InjectionKey } from 'vue';
import type { ControlProps } from '../core/types';

// 数字等控件可以保留尚未写入模型的文本。表单校验和重置也需要处理这份草稿。
export interface ControlDraft {
    error: () => string | undefined;
    reset: () => void;
}
export const controlDraftKey: InjectionKey<Set<ControlDraft>> = Symbol('controlDraft');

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

export function useControlModel<T>(
    props: ControlProps<T>,
    fallback: T,
    emit: { (event: 'update:modelValue', next: T): void; (event: 'change', next: T): void },
) {
    const { value, set } = useBoundValue('modelValue', () => props.modelValue, props.defaultValue, fallback);
    function commit(next: T) {
        if (props.disabled || props.readonly || !set(next)) {
            return false;
        }
        emit('update:modelValue', next);
        emit('change', next);
        return true;
    }
    return { value, commit };
}
