import {
    computed,
    onBeforeUnmount,
    onDeactivated,
    onMounted,
    ref,
    shallowRef,
    type CSSProperties,
    type Ref,
} from 'vue';
import { useBoundValue } from '../../foundation/model';
import { clampWidth, resolveLayout } from '../core/layout';
import type { GridColumn, GridColumnState } from '../core/types';

export function useGridColumns<T extends object>(
    columns: () => readonly GridColumn<T>[],
    state: () => readonly GridColumnState[] | undefined,
    update: (next: GridColumnState[]) => void,
    viewport: Ref<HTMLElement | undefined>,
    extraWidth: () => number,
) {
    const model = useBoundValue<readonly GridColumnState[]>('columnState', state, undefined, []);
    const preview = shallowRef<GridColumnState>();
    const layout = computed(() => resolveLayout(columns(), model.value.value));
    const allColumns = computed(() =>
        layout.value.map((item) => {
            const original = columns().find(({ id }) => id === item.id)!;
            return { ...original, ...item, ...(preview.value?.id === item.id ? preview.value : {}) } as GridColumn<T>;
        }),
    );
    const visibleColumns = computed(() => allColumns.value.filter(({ visible }) => visible));
    const viewportWidth = ref(0);
    let observer: ResizeObserver | undefined;
    onMounted(() => {
        observer = new ResizeObserver(([entry]) => {
            viewportWidth.value = entry.contentRect.width;
        });
        if (viewport.value) {
            observer.observe(viewport.value);
        }
    });
    onBeforeUnmount(() => observer?.disconnect());
    const widths = computed(() => {
        const list = visibleColumns.value;
        const width = list.reduce((sum, col) => sum + col.width!, extraWidth());
        const remaining = Math.max(0, viewportWidth.value - width);
        const stretch = list.findLastIndex((col) => !col.fixed && !col.maxWidth);
        const sizes = list.map(({ width }, i) => width! + (i === stretch ? remaining : 0));
        const pinned = list.reduce((sum, col, i) => sum + (col.fixed ? sizes[i] : 0), 0);
        const styles: CSSProperties[] = list.map((column, i) => {
            const style: CSSProperties = { textAlign: column.align ?? 'left' };
            // 窄屏优先确保滚动区可访问，避免左右固定列重叠。
            if (column.fixed && viewportWidth.value > pinned + 100) {
                style.position = 'sticky';
                style[column.fixed] =
                    `${column.fixed === 'left' ? sizes.slice(0, i).reduce((s, w) => s + w, 0) : sizes.slice(i + 1).reduce((s, w) => s + w, 0)}px`;
            }
            return style;
        });
        return { sizes, styles, total: sizes.reduce((sum, width) => sum + width, extraWidth()) };
    });
    function commit(next: GridColumnState[]) {
        const normalized = resolveLayout(columns(), next);
        if (model.set(normalized)) {
            update(normalized);
        }
    }
    function patchColumn(id: string, patch: Partial<GridColumnState>) {
        commit(layout.value.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
    function canMove(index: number, step: number) {
        const column = allColumns.value[index];
        const adjacent = allColumns.value[index + step];
        return (
            !!adjacent &&
            column.reorderable !== false &&
            adjacent.reorderable !== false &&
            column.fixed === adjacent.fixed
        );
    }
    function moveColumn(index: number, step: number) {
        if (!canMove(index, step)) {
            return;
        }
        const items = [...layout.value];
        items.splice(index + step, 0, ...items.splice(index, 1));
        commit(items);
    }
    function resetColumns() {
        commit([]);
    }
    function resize(column: GridColumn<T>, step: number) {
        patchColumn(column.id, { width: clampWidth(column, Math.max(1, column.width! + step)) });
    }
    let stopDrag: (() => void) | undefined;
    function startResize(event: PointerEvent, column: GridColumn<T>) {
        if (event.button !== 0) {
            return;
        }
        stopDrag?.();
        const element = event.currentTarget as HTMLElement;
        element.setPointerCapture(event.pointerId);
        const move = (e: PointerEvent) => {
            preview.value = {
                id: column.id,
                width: clampWidth(column, Math.max(1, column.width! + e.clientX - event.clientX)),
            };
        };
        const end = (e: PointerEvent) => {
            if (e.type === 'pointerup' && preview.value) {
                patchColumn(column.id, preview.value);
            }
            stopDrag?.();
        };
        stopDrag = () => {
            preview.value = undefined;
            element.removeEventListener('pointermove', move);
            element.removeEventListener('pointerup', end);
            element.removeEventListener('lostpointercapture', end);
            stopDrag = undefined;
        };
        element.addEventListener('pointermove', move);
        element.addEventListener('pointerup', end);
        element.addEventListener('lostpointercapture', end);
    }
    onBeforeUnmount(() => stopDrag?.());
    onDeactivated(() => stopDrag?.());
    return { allColumns, visibleColumns, widths, canMove, moveColumn, patchColumn, resetColumns, resize, startResize };
}
