import { createSearchMatcher, normalizeSearch } from '@prism/utils';
import { computed, getCurrentInstance, onDeactivated, onScopeDispose, ref, shallowReactive, watch } from 'vue';
import { branches, pathId, tracePath, treeSelection, type Branch } from '../core/hierarchy';
import type { LoadChildren, Option, OptionKey } from '../core/types';

interface HierarchyProps {
    options: readonly Option[];
    loadChildren?: LoadChildren;
    disabled?: boolean;
    readonly?: boolean;
}

type LoadError = (error: unknown, option: Option, path: OptionKey[]) => void;

/** 按路径管理懒加载缓存和请求状态；选项或加载器变化时重置，作用域销毁时中止请求。 */
export function useBranches(props: HierarchyProps, onError?: LoadError, onReset?: () => void) {
    const loaded = shallowReactive(new Map<string, readonly Option[]>());
    const pending = shallowReactive(new Map<string, { path: OptionKey[]; controller: AbortController }>());
    const failed = shallowReactive(new Set<string>());
    const roots = computed(() => branches(props.options, !!props.loadChildren, loaded));

    /** 中止指定路径及其后代的待处理请求，省略路径时全部中止，保留已加载结果。 */
    function cancel(prefix: readonly OptionKey[] = []) {
        for (const [id, request] of pending) {
            if (prefix.every((key, index) => key === request.path[index])) {
                pending.delete(id);
                request.controller.abort();
            }
        }
    }
    watch(
        [() => props.options, () => props.loadChildren],
        () => {
            cancel();
            loaded.clear();
            failed.clear();
            onReset?.();
        },
        { deep: true, flush: 'sync' },
    );
    watch(
        () => props.disabled || props.readonly,
        (isBlocked) => {
            if (isBlocked) {
                cancel();
            }
        },
        { flush: 'sync' },
    );
    if (getCurrentInstance()) {
        onDeactivated(() => cancel());
    }
    onScopeDispose(cancel);

    /** 为可交互的未加载节点请求并缓存子项，跳过重复请求；取消后不写入结果也不报告错误。 */
    async function load({ option, id, path, children }: Branch) {
        if (
            !props.loadChildren ||
            children ||
            loaded.has(id) ||
            pending.has(id) ||
            option.disabled ||
            props.disabled ||
            props.readonly
        ) {
            return;
        }
        const trail = tracePath(roots.value, path);
        if (trail.length !== path.length || trail.some((entry) => entry.option.disabled)) {
            return;
        }
        const controller = new AbortController();
        pending.set(id, { path, controller });
        failed.delete(id);
        try {
            const result = await props.loadChildren(option, controller.signal);
            if (!controller.signal.aborted) {
                loaded.set(id, result);
                return result;
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                failed.add(id);
                onError?.(error, option, [...path]);
            }
        } finally {
            // 旧请求即使忽略了 signal，也不能移除同一路径的新请求。
            if (!controller.signal.aborted) {
                pending.delete(id);
            }
        }
    }
    return { roots, pending, failed, load, cancel };
}

export interface TreeStateOptions extends HierarchyProps {
    /** 由调用方回填完整路径，允许不同父节点下使用相同的子项值。 */
    checkedPaths?: readonly (readonly OptionKey[])[];
    /** 默认各项独立；联动仅根据已知子项推导勾选状态。 */
    linked?: boolean;
}

export interface TreeBranch {
    key: string;
    path: OptionKey[];
    label: string;
    labelEn: string;
    disabled: boolean;
    isLeaf: boolean;
    children?: TreeBranch[];
}

/** 搜索只改变投影和临时展开；原始完整路径、勾选状态和常态展开由调用方保留。 */
export function useTreeSearch(tree: () => TreeBranch[]) {
    const query = ref('');
    const searching = computed(() => !!normalizeSearch(query.value));
    const normalExpanded = ref<OptionKey[]>(
        tree()
            .filter((node) => node.children?.length)
            .map((node) => node.key),
    );
    const searchExpanded = ref<OptionKey[]>([]);
    const results = computed(() => {
        const nodes = tree();
        if (!searching.value) {
            return nodes;
        }
        const matches = createSearchMatcher(query.value);
        /** 父节点命中时保留整组，子节点命中时保留原路径上的祖先。 */
        function filter(branches: TreeBranch[]): TreeBranch[] {
            return branches.flatMap((branch) => {
                if (matches(branch.label) || matches(branch.labelEn)) {
                    return [branch];
                }
                const children = filter(branch.children ?? []);
                return children.length ? [{ ...branch, children }] : [];
            });
        }
        return filter(nodes);
    });
    const expandedKeys = computed({
        get: () => (searching.value ? searchExpanded.value : normalExpanded.value),
        /** 隔离搜索期间的展开操作，清空关键词后还原常态展开。 */
        set(keys: OptionKey[]) {
            if (searching.value) {
                searchExpanded.value = keys;
            } else {
                normalExpanded.value = keys;
            }
        },
    });
    watch(results, (nodes) => {
        if (searching.value) {
            const keys: OptionKey[] = [];
            /** 展开完整的匹配路径，而不只展开投影的第一级。 */
            function visit(branches: TreeBranch[]) {
                for (const { key, children } of branches) {
                    if (children?.length) {
                        keys.push(key);
                        visit(children);
                    }
                }
            }
            visit(nodes);
            searchExpanded.value = keys;
        }
    });
    /** 恢复初始展开范围，不影响调用方保留的选择。 */
    function reset() {
        query.value = '';
        normalExpanded.value = tree()
            .filter((node) => node.children?.length)
            .map((node) => node.key);
    }
    return { query, results, expandedKeys, reset };
}

/** 将路径标识和有效禁用状态投影到展示数据，保留原始路径和双语标签。 */
function toTreeBranches(nodes: readonly Branch[], isParentDisabled: boolean): TreeBranch[] {
    return nodes.map(({ id, path, option, children }) => {
        const disabled = isParentDisabled || !!option.disabled;
        return {
            key: id,
            path: [...path],
            label: option.label,
            labelEn: option.labelEn ?? option.label,
            disabled,
            isLeaf: children?.length === 0,
            children: children && toTreeBranches(children, disabled),
        };
    });
}

/**
 * 根据响应式选项和调用方持有的路径计算树状态；同级值须唯一，勾选提案须回填才生效。
 * @example const { treeData, checkedKeys, toggle } = useTreeState(reactive({ options, checkedPaths, linked: true }))
 */
export function useTreeState(props: TreeStateOptions, onError?: LoadError) {
    const data = useBranches(props, onError);
    const treeData = computed(() => toTreeBranches(data.roots.value, !!(props.disabled || props.readonly)));
    const paths = computed(
        () => new Map<OptionKey, readonly OptionKey[]>(props.checkedPaths?.map((path) => [pathId(path), path])),
    );
    const selection = computed(() => treeSelection(data.roots.value, [...paths.value.keys()], !!props.linked, 'path'));
    const checkedKeys = computed(() => {
        const checked: string[] = [];
        const halfChecked: string[] = [];
        for (const [key, state] of selection.value.states) {
            if (state === true) {
                checked.push(key);
            } else if (state === 'mixed') {
                halfChecked.push(key);
            }
        }
        return { checked, halfChecked };
    });
    const loadedKeys = computed(() =>
        [...selection.value.nodes.values()].filter((node) => node.children).map((node) => node.id),
    );
    const loadingKeys = computed(() => [...data.pending.keys()]);
    const failedKeys = computed(() => [...data.failed]);

    /** 返回切换后的完整路径副本；保留未加载的回填值，不把半选态写入结果。 */
    function toggle(key: OptionKey) {
        const state = selection.value;
        const node = state.nodes.get(key);
        const next = node && !props.disabled && !props.readonly ? state.toggle(node) : [...paths.value.keys()];
        return next.map((id) => [...(paths.value.get(id) ?? state.nodes.get(id)!.path)]);
    }

    /** 按当前树键加载或重试；失败记录在 failedKeys，取消和过期响应均不提交。 */
    async function load(key: OptionKey) {
        const node = selection.value.nodes.get(key);
        if (node) {
            await data.load(node);
        }
    }

    /** 取消目标分支及后代请求；仅省略键时才取消全部，未知键不影响其他分支。 */
    function cancel(key?: OptionKey) {
        if (key === undefined) {
            data.cancel();
        } else {
            const node = selection.value.nodes.get(key);
            if (node) {
                data.cancel(node.path);
            }
        }
    }

    return { treeData, checkedKeys, toggle, loadedKeys, loadingKeys, failedKeys, load, cancel };
}
