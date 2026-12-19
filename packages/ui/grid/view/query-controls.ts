import { computed, onBeforeUnmount, onDeactivated, ref, watch, type ComputedRef } from 'vue';
import { filterItems, setColumnFilter, toggleSort } from '../core/interactions';
import type { GridQuery } from '../core/types';

export function useQueryControls(query: ComputedRef<GridQuery>, commit: (next: GridQuery) => void) {
    const searchText = ref(query.value.search);
    const filters = computed(() => filterItems(query.value.filter));
    let timer: ReturnType<typeof setTimeout> | undefined;
    function cancelSearch() {
        clearTimeout(timer);
    }
    function resetSearch() {
        cancelSearch();
        searchText.value = query.value.search;
    }
    watch(() => query.value.search, resetSearch);
    onDeactivated(resetSearch);
    onBeforeUnmount(cancelSearch);
    function changeQuery(patch: Partial<GridQuery>) {
        cancelSearch();
        commit({ ...query.value, page: 1, search: searchText.value, ...patch });
    }
    function submitSearch() {
        changeQuery({ search: searchText.value.trim() });
    }
    function handleSearch(text: string) {
        searchText.value = text;
        cancelSearch();
        timer = setTimeout(submitSearch, 250);
    }
    function clearFilters() {
        changeQuery({ search: '', filter: undefined });
    }
    function getFilter(column: string) {
        const item = filters.value.find((item) => item.op === 'contains' && item.column === column);
        return item?.op === 'contains' ? String(item.value ?? '') : '';
    }
    function handleFilter(column: string, text: string) {
        changeQuery({ filter: setColumnFilter(query.value.filter, column, text) });
    }
    function handleSort(column: string, event: MouseEvent) {
        changeQuery({ sort: toggleSort(query.value.sort, column, event.shiftKey) });
    }
    function sortIndex(column: string) {
        return query.value.sort.findIndex((item) => item.column === column);
    }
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
