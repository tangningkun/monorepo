import { computed, nextTick, ref, watch, type Ref } from 'vue';
import { gridWindow } from '../core/layout';
import type { GridGroup } from '../core/query';
import type { GridVirtual, RowKey } from '../core/types';

export function useGridViewport<T extends object>(options: {
    viewport: Ref<HTMLElement | undefined>;
    virtual: () => GridVirtual | undefined;
    rows: () => readonly T[];
    groups: () => readonly GridGroup[];
    key: (row: T) => RowKey;
}) {
    const collapsed = ref(new Set<string>());
    const scroll = ref(0);
    const range = computed(() => gridWindow(options.rows().length, scroll.value, options.virtual()));
    const groupStarts = computed(() => {
        const starts = new Map<number, GridGroup[]>();
        for (const group of options.groups()) {
            const items = starts.get(group.start) ?? [];
            items.push(group);
            starts.set(group.start, items);
        }
        return starts;
    });
    const items = computed(() => {
        const result: { index: number; row: T; key: RowKey; groups: GridGroup[]; hidden: boolean }[] = [];
        const rows = options.rows();
        const { start, end } = range.value;
        // 按页内区间跳过折叠组的所有后代，保留当前组头和同一行前面的父组头。
        for (let index = start; index < end;) {
            const groups = groupStarts.value.get(index) ?? [];
            const position = groups.findIndex((group) => collapsed.value.has(group.key));
            const hidden = position !== -1;
            const row = rows[index];
            result.push({
                index,
                row,
                key: options.key(row),
                groups: hidden ? groups.slice(0, position + 1) : groups,
                hidden,
            });
            index = hidden ? groups[position].end : index + 1;
        }
        return result;
    });
    function toggleGroup(key: string) {
        if (!collapsed.value.delete(key)) {
            collapsed.value.add(key);
        }
    }
    function handleScroll() {
        if (options.virtual()) {
            scroll.value = options.viewport.value?.scrollTop ?? 0;
        }
    }
    function setTop(top: number) {
        const viewport = options.viewport.value;
        if (!viewport) {
            return;
        }
        viewport.scrollTop = top;
        handleScroll();
    }
    watch(options.rows, () => setTop(0));
    async function reveal(key: RowKey) {
        const index = options.rows().findIndex((row) => options.key(row) === key);
        if (index < 0) {
            return false;
        }
        for (const group of options.groups()) {
            if (group.start <= index && group.end > index) {
                collapsed.value.delete(group.key);
            }
        }
        const virtual = options.virtual();
        if (virtual) {
            setTop(index * virtual.rowHeight);
        }
        await nextTick();
        const viewport = options.viewport.value;
        const tr = viewport?.querySelector<HTMLElement>(`tr[data-index="${index}"]`);
        if (!viewport || !tr) {
            return false;
        }
        if (!virtual) {
            tr.scrollIntoView({ block: 'nearest' });
        }
        tr.focus({ preventScroll: true });
        return true;
    }
    return { range, items, collapsed, toggleGroup, handleScroll, reveal, setTop };
}
