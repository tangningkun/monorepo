import { shallowRef, watch, type ShallowRef } from 'vue';

interface FieldOptions<T> {
    key: string;
    storage: () => Pick<Storage, 'getItem' | 'setItem'>;
    parse: (raw: string) => T | undefined;
    serialize?: (value: T) => string;
}

/** 在 Setup Store 中按字段显式启用持久化；仅接受校验通过的值，不回写初始值。 */
export function persistedRef<T extends string | number | boolean>(initial: T, options: FieldOptions<T>): ShallowRef<T> {
    // T 被限制为原始值，不会命中 Vue 对已有 Ref 原样返回的分支。
    const value = shallowRef(initial) as ShallowRef<T>;
    let raw: string | null = null;
    try {
        raw = options.storage().getItem(options.key);
    } catch (error) {
        console.warn(`Unable to read preference ${options.key}`, error);
    }
    if (raw !== null) {
        const restored = options.parse(raw);
        if (restored === undefined) {
            console.warn(`Ignoring invalid preference ${options.key}`);
        } else {
            value.value = restored;
        }
    }
    watch(
        value,
        (next) => {
            const raw = options.serialize ? options.serialize(next) : String(next);
            try {
                options.storage().setItem(options.key, raw);
            } catch (error) {
                console.warn(`Unable to save preference ${options.key}`, error);
            }
        },
        { flush: 'sync' },
    );
    return value;
}
