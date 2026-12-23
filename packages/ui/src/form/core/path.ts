type Path = string | readonly (string | number)[];
/** 统一为路径片段列表，字符串按单个字段名处理，不按点号拆分。 */
const parts = (path: Path) => (typeof path === 'string' ? [path] : path);
/** 为字段注册表生成路径键，使单个字段名与对应的单段路径共用同一键。 */
export const fieldKey = (path: Path) => JSON.stringify(parts(path));

/** 按完整路径匹配字段，忽略大小写并兼容数组下标；只剥离调用方指定的外层前缀，歧义时回退到摘要。 */
export function matchFieldPath<const F extends readonly { path: Path }[]>(
    member: string,
    fields: F,
    prefixes: readonly string[] = [],
): F[number]['path'] | undefined {
    const name = member.replace(/\[(\d+)\]/g, '.$1').toLowerCase();
    const candidates = new Set(
        prefixes
            .filter((prefix) => name.startsWith(`${prefix.toLowerCase()}.`))
            .map((prefix) => name.slice(prefix.length + 1)),
    );
    const exact: F[number]['path'][] = [];
    const stripped: F[number]['path'][] = [];
    for (const { path } of fields) {
        const key = parts(path).join('.').toLowerCase();
        if (key === name) {
            exact.push(path);
        } else if (candidates.has(key)) {
            stripped.push(path);
        }
    }
    const matches = exact.length ? exact : stripped;
    return matches.length === 1 ? matches[0] : undefined;
}

/** 检查路径是否逐层指向自有属性；缺失字段、非法数组下标或保留的对象键会抛错。 */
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
/** 按路径读取模型值，中间节点缺失或不是对象时返回 undefined。 */
export function read(model: object, path: Path): unknown {
    return parts(path).reduce<unknown>(
        (item, key) => (item && typeof item === 'object' ? Reflect.get(item, key) : undefined),
        model,
    );
}
/** 校验已有路径后返回写入新值的模型副本，未经过的分支与原模型共享引用。 */
export function write<M extends object>(model: M, path: Path, value: unknown): M {
    checkPath(model, path);
    const keys = parts(path);
    /** 逐层浅复制路径上的对象或数组，只在最后一段写入目标值。 */
    function update(item: object, index: number): object {
        const key = keys[index];
        const next = Array.isArray(item) ? [...item] : { ...item };
        Reflect.set(next, key, index === keys.length - 1 ? value : update(Reflect.get(item, key), index + 1));
        return next;
    }
    return update(model, 0) as M;
}

/** 递归复制表单的普通记录和数组，也可读取 Vue 响应式对象；不保留自定义原型。 */
export function snapshot<T>(value: T): T {
    if (Array.isArray(value)) {
        return value.map(snapshot) as T;
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, snapshot(item)])) as T;
    }
    return value;
}
/** 递归比较表单记录和数组的自有可枚举字符串键及其值，基础值按 Object.is 判断。 */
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
