import { computed, nextTick, onBeforeUnmount, onDeactivated, ref, watch, watchPostEffect, type Ref } from 'vue';
import { groupBy, throttle } from '@prism/utils';
import { gridWindow } from '../core/layout';
import type { GridGroup } from '../core/query';
import type { GridVirtual, RowKey } from '../core/types';

const SCROLL_INTERVAL_MS = 16;

/** 共享列宽与虚拟窗口测量。停用时断开观察，恢复后按当前字号、表头和滚动条重新布局。 */
export function useGridSize(
    viewport: Ref<HTMLElement | undefined>,
    isActive: Ref<boolean>,
    virtual: Ref<GridVirtual | undefined>,
) {
    const viewportWidth = ref(0);
    const viewportInset = ref(0);
    watchPostEffect((cleanup) => {
        const region = viewport.value;
        if (!isActive.value || !region) {
            return;
        }
        const header = virtual.value ? region.querySelector('thead') : null;
        let frame = 0;
        const observer = new ResizeObserver((entries) => {
            if (!region.isConnected) {
                return;
            }
            const box = entries.find((entry) => entry.target === region);
            if (box) {
                viewportWidth.value = box.contentRect.width;
            }
            if (header) {
                // 下一帧再调整外框，避免在当前 ResizeObserver 通知中回写被观察的高度。
                cancelAnimationFrame(frame);
                frame = requestAnimationFrame(() => {
                    viewportInset.value = header.offsetHeight + region.offsetHeight - region.clientHeight;
                });
            }
        });
        observer.observe(region);
        if (header) {
            observer.observe(header);
        }
        cleanup(() => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        });
    });
    return { viewportWidth, viewportInset };
}

/** 管理虚拟窗口和折叠分组；程序定位必须在下一次渲染前同步更新可见范围。 */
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
    const groupStarts = computed(() => groupBy(options.groups(), (group) => group.start));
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
    /** 按分组路径切换折叠状态，保留子分组原有的展开选择。 */
    function toggleGroup(key: string) {
        if (!collapsed.value.delete(key)) {
            collapsed.value.add(key);
        }
    }
    /** 读取最新滚动位置，不持有延迟执行时已经失效的 DOM 事件。 */
    function syncScroll() {
        if (options.virtual()) {
            scroll.value = options.viewport.value?.scrollTop ?? 0;
        }
    }
    const handleScroll = throttle(syncScroll, SCROLL_INTERVAL_MS);
    onDeactivated(handleScroll.cancel);
    onBeforeUnmount(handleScroll.cancel);
    /** 按像素定位后同步虚拟窗口，取消旧滚动事件的尾调用。 */
    function setTop(top: number) {
        const viewport = options.viewport.value;
        if (!viewport) {
            return;
        }
        viewport.scrollTop = top;
        handleScroll.cancel();
        syncScroll();
    }
    watch(options.rows, () => setTop(0));
    /** 展开目标行所属分组，等待渲染后聚焦；当前页无此键或未渲染时返回 false。 */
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
