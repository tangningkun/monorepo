import type { Option, OptionKey } from './types';

export type TreeSelectValue = OptionKey | OptionKey[] | null;
export type CascaderValue = OptionKey[] | OptionKey[][];

export interface Branch {
    id: string;
    option: Option;
    path: OptionKey[];
    position: number;
    size: number;
    // 未加载与已知空列表不能合并，否则级联选择会提前提交父节点。
    children: Branch[] | undefined;
}

/** 将整条选项路径编码为缓存键，区分不同父节点下的同名选项及数字、字符串键。 */
export function pathId(path: readonly OptionKey[]) {
    return JSON.stringify(path);
}

/** 构建带路径和同级位置的选项树；子项为 undefined 表示尚未加载，空数组表示叶子。 */
export function branches(
    options: readonly Option[],
    lazy = false,
    loaded: ReadonlyMap<string, readonly Option[]> = new Map(),
    parent: readonly OptionKey[] = [],
): Branch[] {
    return options.map((option, index) => {
        const path = [...parent, option.value];
        const id = pathId(path);
        const children = option.leaf ? [] : (option.children ?? (lazy ? loaded.get(id) : []));
        return {
            id,
            option,
            path,
            position: index + 1,
            size: options.length,
            children: children && branches(children, lazy, loaded, path),
        };
    });
}

/** 沿选项键逐层查找，遇到缺失或未加载的节点时返回已匹配的路径前缀。 */
export function tracePath(roots: readonly Branch[], path: readonly OptionKey[]) {
    const trail: Branch[] = [];
    let level = roots;
    for (const key of path) {
        const node = level.find((entry) => entry.option.value === key);
        if (!node) {
            break;
        }
        trail.push(node);
        level = node.children ?? [];
    }
    return trail;
}

/** 按显示顺序展平树，保留禁用节点但不展开其后代。 */
export function visibleTree(roots: readonly Branch[], expanded: ReadonlySet<string>) {
    const rows: Branch[] = [];
    /** 先将当前节点写入行列表，再按原顺序追加已展开且可用的分支下的子行。 */
    function visit(node: Branch) {
        rows.push(node);
        if (expanded.has(node.id) && !node.option.disabled) {
            node.children?.forEach(visit);
        }
    }
    roots.forEach(visit);
    return rows;
}

/** 在可用行间循环移动焦点，Home 和 End 直达首尾；无可用行时返回 undefined。 */
export function moveBranch(rows: readonly Branch[], current: string | undefined, key: string): Branch | undefined {
    const enabled = rows.filter((node) => !node.option.disabled);
    const index = enabled.findIndex((node) => node.id === current);
    if (key === 'Home' || key === 'End' || index < 0) {
        return enabled[key === 'End' || key === 'ArrowUp' ? enabled.length - 1 : 0];
    }
    const step = key === 'ArrowUp' ? -1 : 1;
    return enabled[(index + step + enabled.length) % enabled.length];
}

type Check = boolean | 'mixed';

/** 默认按选项值索引；不同分支可复用值时，传入完整路径键并指定 path 模式。 */
export function treeSelection(
    roots: readonly Branch[],
    keys: OptionKey[],
    linked: boolean,
    identity: 'value' | 'path' = 'value',
) {
    const selected = new Set(keys);
    const nodes = new Map<OptionKey, Branch>();
    const states = new Map<string, Check>();
    /** 索引、继承和切换必须使用同一类键，不能用显示顺序或标签定位。 */
    const getKey = (node: Branch) => (identity === 'path' ? node.id : node.option.value);
    /** 判断节点能否参与勾选联动，禁用项不计入父级全选判断。 */
    const enabled = (node: Branch) => !node.option.disabled;

    /** 递归登记节点，向已加载的可用子项传递选中状态，再按路径记录并返回勾选结果。 */
    function inspect(node: Branch, inherited: boolean): Check {
        const { children } = node;
        const key = getKey(node);
        if (identity === 'path' && nodes.has(key)) {
            throw new Error(`Duplicate tree path: ${node.id}`);
        }
        nodes.set(key, node);
        if (inherited && children && enabled(node)) {
            selected.add(key);
        }
        const own = selected.has(key);
        const checks: Check[] = [];
        children?.forEach((child) => {
            const check = inspect(child, linked && own && enabled(node));
            if (enabled(child)) {
                checks.push(check);
            }
        });
        let state: Check = own;
        if (linked && enabled(node) && checks.length) {
            state = checks.every((check) => check === true) || (checks.some(Boolean) && 'mixed');
        }
        states.set(node.id, state);
        return state;
    }
    roots.forEach((node) => inspect(node, false));

    /** 切换节点并返回新的选中键；路径含禁用项或联动目标尚未加载时保留原值。 */
    function toggle(node: Branch) {
        const trail = tracePath(roots, node.path);
        if (trail.length !== node.path.length || !trail.every(enabled) || (linked && !node.children)) {
            return keys;
        }
        const next = new Set(selected);
        if (!linked) {
            const key = getKey(node);
            if (!next.delete(key)) {
                next.add(key);
            }
            return [...next];
        }

        /** 将已加载的可用后代追加到联动范围，跳过未加载分支以免误报全选。 */
        function collect(parent: Branch) {
            parent.children?.forEach((child) => {
                if (enabled(child) && child.children) {
                    trail.push(child);
                    collect(child);
                }
            });
        }
        collect(node);
        const leaves = trail.filter((entry) => !entry.children?.some(enabled));
        if (!leaves.length) {
            return keys;
        }
        const add = leaves.some((leaf) => !selected.has(getKey(leaf)));
        const updated = new Map(states);
        for (let i = trail.length - 1; i >= 0; i--) {
            const entry = trail[i];
            const children = entry.children?.filter(enabled) ?? [];
            updated.set(entry.id, children.length ? children.every((child) => updated.get(child.id) === true) : add);
        }
        for (const entry of trail) {
            if (updated.get(entry.id)) {
                next.add(getKey(entry));
            } else {
                next.delete(getKey(entry));
            }
        }
        return [...next];
    }
    return { nodes, states, toggle };
}

/** 把级联单选和多选值统一为路径列表，空值不生成空路径。 */
export function selectedPaths(value: CascaderValue): OptionKey[][] {
    if (!value.length) {
        return [];
    }
    return Array.isArray(value[0]) ? (value as OptionKey[][]) : [value as OptionKey[]];
}

/** 只接受可用且已确认的叶子节点；单选替换路径，多选按完整路径切换。 */
export function choosePath(value: CascaderValue, node: Branch, multiple: boolean): CascaderValue {
    if (node.option.disabled || node.children?.length !== 0) {
        return value;
    }
    const paths = selectedPaths(value);
    const selected = paths.some((path) => pathId(path) === node.id);
    if (!multiple) {
        return selected ? value : [...node.path];
    }
    return (selected ? paths.filter((path) => pathId(path) !== node.id) : [...paths, node.path]).map((path) => [
        ...path,
    ]);
}
