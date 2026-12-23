/** 通过键选择器分组；按首次出现顺序返回 Map，区分数字键 0 与字符串键 "0"。 */
export function groupBy<T, K>(items: readonly T[], keyOf: (item: T) => K): Map<K, T[]> {
    const groups = new Map<K, T[]>();
    for (const item of items) {
        const key = keyOf(item);
        const group = groups.get(key);
        if (group) {
            group.push(item);
        } else {
            groups.set(key, [item]);
        }
    }
    return groups;
}

export interface TreeNode<T> {
    data: T;
    children: TreeNode<T>[];
}

/**
 * 通过键选择器将平铺记录建树，缺失父级视为根节点，原数据存于 data。
 * @example buildTree(rows, row => row.id, row => row.parentId)
 * @throws 主键重复或存在循环父子关系时拒绝构建不完整的树。
 */
export function buildTree<T, K extends string | number>(
    items: readonly T[],
    idOf: (item: T) => K,
    parentOf: (item: T) => K | null | undefined,
): TreeNode<T>[] {
    const nodes = new Map<K, TreeNode<T>>();
    for (const data of items) {
        const id = idOf(data);
        if (nodes.has(id)) {
            throw new Error(`Duplicate tree key: ${id}`);
        }
        nodes.set(id, { data, children: [] });
    }
    const roots: TreeNode<T>[] = [];
    for (const node of nodes.values()) {
        const parentId = parentOf(node.data);
        const parent = parentId === null || parentId === undefined ? undefined : nodes.get(parentId);
        (parent ? parent.children : roots).push(node);
    }
    // 每个节点至多有一个父级，因此只有环及其后代无法从根节点到达。
    if (flattenTree(roots).length !== nodes.size) {
        throw new Error('Circular tree relationship');
    }
    return roots;
}

/** 按父节点优先的深度优先顺序展开 buildTree 的结果，返回原始数据对象。 */
export function flattenTree<T>(roots: readonly TreeNode<T>[]): T[] {
    const stack = [...roots].reverse();
    const result: T[] = [];
    while (stack.length) {
        const { data, children } = stack.pop()!;
        result.push(data);
        for (let index = children.length - 1; index >= 0; index--) {
            stack.push(children[index]);
        }
    }
    return result;
}
