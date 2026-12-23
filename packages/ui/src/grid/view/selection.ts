import { computed, watch } from 'vue';
import { useBoundValue } from '../../foundation/model';
import { selectKeys } from '../core/interactions';
import type { GridSelectionChange, RowKey } from '../core/types';

/** 按行键维护选择和详情展开状态，整页勾选只统计多选模式下当前页的可选行。 */
export function useGridSelection<T extends object>(options: {
    selected: () => readonly RowKey[] | undefined;
    expanded: () => readonly RowKey[] | undefined;
    mode: () => 'single' | 'multiple' | 'none';
    selectable: (row: T) => boolean;
    key: (row: T) => RowKey;
    rows: () => readonly T[];
    onSelect: (change: GridSelectionChange) => void;
    onExpand: (keys: RowKey[]) => void;
}) {
    const selection = useBoundValue<readonly RowKey[]>('selectedKeys', options.selected, undefined, []);
    const expansion = useBoundValue<readonly RowKey[]>('expandedKeys', options.expanded, undefined, []);
    const expanded = computed(() => new Set(expansion.value.value));
    const selected = computed(() => {
        const keys = selection.value.value;
        return new Set(options.mode() === 'none' ? [] : options.mode() === 'single' ? keys.slice(0, 1) : keys);
    });
    const pageKeys = computed(() =>
        options.mode() === 'multiple' ? options.rows().filter(options.selectable).map(options.key) : [],
    );
    const pageCount = computed(() =>
        pageKeys.value.reduce<number>((count, key) => count + Number(selected.value.has(key)), 0),
    );
    const isPageSelected = computed(() => !!pageCount.value && pageCount.value === pageKeys.value.length);
    /** 比较新旧选中键，仅在有增删时同步完整列表和差异，忽略单纯的顺序变化。 */
    function setSelection(keys: RowKey[]) {
        const current = new Set(selection.value.value);
        const next = new Set(keys);
        const added = keys.filter((key) => !current.has(key));
        const removed = [...current].filter((key) => !next.has(key));
        if ((added.length || removed.length) && selection.set(keys)) {
            options.onSelect({ keys, added, removed });
        }
    }
    /** 通过展开状态模型同步详情行键，受控模式由外层确认新列表。 */
    function setExpanded(keys: RowKey[]) {
        if (expansion.set(keys)) {
            options.onExpand(keys);
        }
    }
    /** 切换指定行的详情展开状态，保留其他行的展开选择。 */
    function toggleExpanded(key: RowKey) {
        setExpanded(selectKeys([...expanded.value], [key], !expanded.value.has(key)));
    }
    /** 跳过禁选行，单选时替换原选择，多选时切换当前行。 */
    function toggleSelection(row: T) {
        if (options.mode() === 'none' || !options.selectable(row)) {
            return;
        }
        const key = options.key(row);
        setSelection(
            options.mode() === 'single' ? [key] : selectKeys([...selected.value], [key], !selected.value.has(key)),
        );
    }
    /** 全选当前页可选行，已全选时改为取消，保留其他页的选择。 */
    function togglePage() {
        setSelection(selectKeys([...selected.value], pageKeys.value, !isPageSelected.value));
    }
    /** 清空跨页选择并上报移除的行键，不影响详情展开状态。 */
    function clearSelection() {
        setSelection([]);
    }
    /** 数据源更新或删除成功后，同步剔除选择和展开列表中不再保留的行键。 */
    function retainKeys(keep: (key: RowKey) => boolean) {
        setSelection([...selected.value].filter(keep));
        const keys = [...expanded.value].filter(keep);
        if (keys.length !== expanded.value.size) {
            setExpanded(keys);
        }
    }
    watch(options.mode, () => setSelection([...selected.value]));
    return {
        selected,
        expanded,
        toggleExpanded,
        toggleSelection,
        togglePage,
        clearSelection,
        retainKeys,
        isPageSelected,
        pageKeys,
        pageCount,
    };
}
