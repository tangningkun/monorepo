import { computed, watch } from 'vue';
import { useBoundValue } from '../../foundation/model';
import { selectKeys } from '../core/interactions';
import type { GridSelectionChange, RowKey } from '../core/types';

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
    function setSelection(keys: RowKey[]) {
        const current = new Set(selection.value.value);
        const next = new Set(keys);
        const added = keys.filter((key) => !current.has(key));
        const removed = [...current].filter((key) => !next.has(key));
        if ((added.length || removed.length) && selection.set(keys)) {
            options.onSelect({ keys, added, removed });
        }
    }
    function setExpanded(keys: RowKey[]) {
        if (expansion.set(keys)) {
            options.onExpand(keys);
        }
    }
    function toggleExpanded(key: RowKey) {
        setExpanded(selectKeys([...expanded.value], [key], !expanded.value.has(key)));
    }
    function toggleSelection(row: T) {
        if (options.mode() === 'none' || !options.selectable(row)) {
            return;
        }
        const key = options.key(row);
        setSelection(
            options.mode() === 'single' ? [key] : selectKeys([...selected.value], [key], !selected.value.has(key)),
        );
    }
    function togglePage() {
        setSelection(selectKeys([...selected.value], pageKeys.value, !isPageSelected.value));
    }
    function clearSelection() {
        setSelection([]);
    }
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
