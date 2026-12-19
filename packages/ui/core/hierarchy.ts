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

export function pathId(path: readonly OptionKey[]) {
    return JSON.stringify(path);
}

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

export function visibleTree(roots: readonly Branch[], expanded: ReadonlySet<string>) {
    const rows: Branch[] = [];
    function visit(node: Branch) {
        rows.push(node);
        if (expanded.has(node.id) && !node.option.disabled) {
            node.children?.forEach(visit);
        }
    }
    roots.forEach(visit);
    return rows;
}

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

export function treeSelection(roots: readonly Branch[], keys: OptionKey[], linked: boolean) {
    const selected = new Set(keys);
    const nodes = new Map<OptionKey, Branch>();
    const states = new Map<string, Check>();
    const enabled = (node: Branch) => !node.option.disabled;

    function inspect(node: Branch, inherited: boolean): Check {
        const { option, children } = node;
        nodes.set(option.value, node);
        if (inherited && children && enabled(node)) {
            selected.add(option.value);
        }
        const own = selected.has(option.value);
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

    function toggle(node: Branch) {
        const trail = tracePath(roots, node.path);
        if (!trail.every(enabled) || (linked && !node.children)) {
            return keys;
        }
        const next = new Set(selected);
        if (!linked) {
            if (!next.delete(node.option.value)) {
                next.add(node.option.value);
            }
            return [...next];
        }

        // 未加载分支不参与批量写入，也不能让父节点误报全选。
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
        const add = leaves.some((leaf) => !selected.has(leaf.option.value));
        const updated = new Map(states);
        for (let i = trail.length - 1; i >= 0; i--) {
            const entry = trail[i];
            const children = entry.children?.filter(enabled) ?? [];
            updated.set(entry.id, children.length ? children.every((child) => updated.get(child.id) === true) : add);
        }
        for (const entry of trail) {
            if (updated.get(entry.id)) {
                next.add(entry.option.value);
            } else {
                next.delete(entry.option.value);
            }
        }
        return [...next];
    }
    return { nodes, states, toggle };
}

export function selectedPaths(value: CascaderValue): OptionKey[][] {
    if (!value.length) {
        return [];
    }
    return Array.isArray(value[0]) ? (value as OptionKey[][]) : [value as OptionKey[]];
}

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
