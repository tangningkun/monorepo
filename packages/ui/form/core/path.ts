type Path = string | readonly (string | number)[];
const parts = (path: Path) => (typeof path === 'string' ? [path] : path);
export const fieldKey = (path: Path) => JSON.stringify(parts(path));

export function checkPath(model: object, path: Path) {
    const segments = parts(path);
    let current: unknown = model;
    if (!Array.isArray(segments) || typeof segments[0] !== 'string') {
        throw new Error(`Invalid field path: ${fieldKey(path)}`);
    }
    for (const key of segments) {
        if (
            !current ||
            typeof current !== 'object' ||
            !Object.hasOwn(current, key) ||
            (Array.isArray(current)
                ? typeof key !== 'number' || !Number.isSafeInteger(key) || key < 0
                : typeof key !== 'string' || !key || ['__proto__', 'prototype', 'constructor'].includes(key))
        ) {
            throw new Error(`Invalid field path: ${fieldKey(path)}`);
        }
        current = Reflect.get(current, key);
    }
}
export function read(model: object, path: Path): unknown {
    return parts(path).reduce<unknown>(
        (item, key) => (item && typeof item === 'object' ? Reflect.get(item, key) : undefined),
        model,
    );
}
export function write<M extends object>(model: M, path: Path, value: unknown): M {
    checkPath(model, path);
    const keys = parts(path);
    function update(item: object, index: number): object {
        const key = keys[index];
        const next = Array.isArray(item) ? [...item] : { ...item };
        Reflect.set(next, key, index === keys.length - 1 ? value : update(Reflect.get(item, key), index + 1));
        return next;
    }
    return update(model, 0) as M;
}

// 表单值为普通记录和数组。逐层复制也适用于 Vue 传入的响应式对象。
export function snapshot<T>(value: T): T {
    if (Array.isArray(value)) {
        return value.map(snapshot) as T;
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshot(item)])) as T;
    }
    return value;
}
export function same(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) {
        return true;
    }
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) {
        return false;
    }
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => Object.hasOwn(b, key) && same(Reflect.get(a, key), Reflect.get(b, key)))
    );
}
