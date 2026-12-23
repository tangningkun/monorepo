import { computed, onBeforeUnmount, onDeactivated, shallowRef, type CSSProperties, type Ref } from 'vue';
import { useBoundValue } from '../../foundation/model';
import { clampWidth, resolveLayout } from '../core/layout';
import type { GridColumn, GridColumnState } from '../core/types';

/** 合并声明列和用户布局，随视口宽度计算可见列尺寸与固定偏移。 */
export function useGridColumns<T extends object>(
    columns: () => readonly GridColumn<T>[],
    state: () => readonly GridColumnState[] | undefined,
    update: (next: GridColumnState[]) => void,
    viewportWidth: Ref<number>,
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
    /** 按当前列声明校正布局，再通过列状态模型通知外层更新。 */
    function commit(next: GridColumnState[]) {
        const normalized = resolveLayout(columns(), next);
        if (model.set(normalized)) {
            update(normalized);
        }
    }
    /** 合并指定列的局部设置后提交完整布局，保留其余列的配置。 */
    function patchColumn(id: string, patch: Partial<GridColumnState>) {
        commit(layout.value.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    }
    /** 检查目标位置是否存在，只有固定区域相同且两列均允许重排时才能移动。 */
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
    /** 按相对步数移动布局中的列，不允许跨固定区域或移出列列表。 */
    function moveColumn(index: number, step: number) {
        if (!canMove(index, step)) {
            return;
        }
        const items = [...layout.value];
        items.splice(index + step, 0, ...items.splice(index, 1));
        commit(items);
    }
    /** 丢弃自定义列状态，按当前列声明重新生成布局。 */
    function resetColumns() {
        commit([]);
    }
    /** 按像素增量调整列宽，提交前限制在该列允许的宽度范围内。 */
    function resize(column: GridColumn<T>, step: number) {
        patchColumn(column.id, { width: clampWidth(column, Math.max(1, column.width! + step)) });
    }
    let stopDrag: (() => void) | undefined;
    /** 仅响应指针主按钮，结束上次拖动并捕获指针，拖动期间只预览列宽。 */
    function startResize(event: PointerEvent, column: GridColumn<T>) {
        if (event.button !== 0) {
            return;
        }
        stopDrag?.();
        const element = event.currentTarget as HTMLElement;
        element.setPointerCapture(event.pointerId);
        /** 根据指针相对起点的水平位移更新预览宽度，不累计上次移动的偏移。 */
        const move = (e: PointerEvent) => {
            preview.value = {
                id: column.id,
                width: clampWidth(column, Math.max(1, column.width! + e.clientX - event.clientX)),
            };
        };
        /** 仅在松开指针时提交预览值，丢失指针捕获时直接结束拖动。 */
        const end = (e: PointerEvent) => {
            if (e.type === 'pointerup' && preview.value) {
                patchColumn(column.id, preview.value);
            }
            stopDrag?.();
        };
        /** 清除预览并移除本轮拖动监听，避免组件停用后继续修改列宽。 */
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
