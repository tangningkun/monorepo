import { debounce } from '@prism/utils';
import { computed, onBeforeUnmount, onDeactivated, ref, watch, type ComputedRef } from 'vue';
import { filterItems, setColumnFilter, toggleSort } from '../core/interactions';
import { applyGridFilters } from '../core/query';
import type { GridQuery } from '../core/types';

const SEARCH_DELAY_MS = 250;

/** 输入时延迟提交，排序、翻页或离开页面时取消旧搜索，避免覆盖新查询。 */
export function useQueryControls(query: ComputedRef<GridQuery>, commit: (next: GridQuery) => void) {
    const searchText = ref(query.value.search);
    const filters = computed(() => filterItems(query.value.filter));
    const scheduleSearch = debounce(submitSearch, SEARCH_DELAY_MS);
    /** 路由回填或页面停用时，丢弃尚未提交的输入。 */
    function resetSearch() {
        scheduleSearch.cancel();
        searchText.value = query.value.search;
    }
    watch(query, resetSearch);
    onDeactivated(resetSearch);
    onBeforeUnmount(scheduleSearch.cancel);
    /** 将查询变化合并为一次提交，并重置到第一页。 */
    function changeQuery(patch: Partial<GridQuery>) {
        scheduleSearch.cancel();
        commit({ ...query.value, page: 1, search: searchText.value, ...patch });
    }
    /** 用户按回车或防抖到期时提交当前搜索词，并取消未执行的尾调用。 */
    function submitSearch() {
        changeQuery({ search: searchText.value.trim() });
    }
    /** 立即显示输入内容，仅对查询提交防抖。 */
    function handleSearch(text: string) {
        searchText.value = text;
        scheduleSearch();
    }
    /** 清空搜索和列条件，但保留排序与分组。 */
    function clearFilters() {
        scheduleSearch.cancel();
        commit(applyGridFilters(query.value));
    }
    /** 为列筛选框读取包含条件，其他条件不回填为文本。 */
    function getFilter(column: string) {
        const item = filters.value.find((item) => item.op === 'contains' && item.column === column);
        return item?.op === 'contains' ? String(item.value ?? '') : '';
    }
    /** 只替换目标列的文本条件，保留其他筛选项。 */
    function handleFilter(column: string, text: string) {
        changeQuery({ filter: setColumnFilter(query.value.filter, column, text) });
    }
    /** 点击表头切换排序，按住 Shift 时保留其他排序列。 */
    function handleSort(column: string, event: MouseEvent) {
        changeQuery({ sort: toggleSort(query.value.sort, column, event.shiftKey) });
    }
    /** 返回列的排序优先级下标，未参与排序时返回 -1。 */
    function sortIndex(column: string) {
        return query.value.sort.findIndex((item) => item.column === column);
    }
    /** 选中列后按该列升序分组，清空选择时恢复平铺。 */
    function handleGroup(value: unknown) {
        changeQuery({ groupBy: typeof value === 'string' && value ? [{ column: value, direction: 'asc' }] : [] });
    }
    return {
        searchText,
        handleSearch,
        submitSearch,
        resetSearch,
        changeQuery,
        clearFilters,
        getFilter,
        handleFilter,
        handleSort,
        sortIndex,
        handleGroup,
    };
}
