import {
    computed,
    nextTick,
    onActivated,
    onBeforeUnmount,
    onDeactivated,
    ref,
    shallowRef,
    watch,
    type ComputedRef,
} from 'vue';
import { runGridQuery, validateGridResult, validateRows, type GridGroup } from '../core/query';
import { isDataColumn } from '../core/layout';
import type {
    GridColumn,
    GridLoad,
    GridQuery,
    GridRequest,
    GridResult,
    RowIdentity,
    Scalar,
    SummarySpec,
} from '../core/types';

interface DataOptions<T extends object> {
    columns: () => readonly GridColumn<T>[];
    rows: () => readonly T[] | undefined;
    rowKey: () => RowIdentity<T>;
    load: () => GridLoad<T> | undefined;
    summaries: () => readonly SummarySpec[];
    query: ComputedRef<GridQuery>;
    paging: ComputedRef<boolean>;
    correctPage: (page: number) => void;
    onStart: (request: GridRequest) => void;
    onLoaded: (result: GridResult<T>) => void;
    onError: (error: unknown) => void;
}

export function useGridData<T extends object>(options: DataOptions<T>) {
    const request = computed<GridRequest>(() => ({
        query: options.query.value,
        searchColumns: options
            .columns()
            .filter((column) => column.searchable && isDataColumn(column))
            .map(({ id }) => id),
        summaries: options.summaries(),
    }));
    const source = computed(() => {
        const rows = options.rows();
        if (!!rows === !!options.load()) {
            throw new Error('Provide either rows or load');
        }
        if (rows) {
            validateRows(rows, options.rowKey());
        }
        return rows;
    });
    const local = computed(
        () => source.value && runGridQuery(source.value, options.columns(), request.value, options.paging.value),
    );
    watch(
        [() => local.value?.page, () => options.query.value.page],
        ([page]) => {
            if (page && page !== options.query.value.page) {
                options.correctPage(page);
            }
        },
        { immediate: true },
    );
    const remote = shallowRef<{
        rows: readonly T[];
        total: number;
        summaries: Record<string, Scalar>;
        groups: GridGroup[];
    }>();
    const empty = { rows: [] as T[], total: 0, summaries: {} as Record<string, Scalar>, groups: [] as GridGroup[] };
    const isLoading = ref(false);
    const loadFailure = shallowRef<{ error: unknown }>();
    let controller: AbortController | undefined;
    let isActive = true;
    let correction: string | undefined;

    function cancel() {
        controller?.abort();
        controller = undefined;
        isLoading.value = false;
    }
    async function reload() {
        cancel();
        loadFailure.value = undefined;
        remote.value = undefined;
        const load = options.load();
        if (!load || !isActive) {
            return;
        }
        // 可序列化的请求快照不携带 Vue 代理；即使适配器忽略中止信号，过期结果也不能落地。
        const snapshot: GridRequest = JSON.parse(JSON.stringify(request.value));
        const isCorrection = correction === JSON.stringify(snapshot);
        correction = undefined;
        const current = new AbortController();
        controller = current;
        isLoading.value = true;
        try {
            if (
                !options.paging.value ||
                snapshot.query.groupBy.length ||
                snapshot.summaries.some(({ scope }) => scope === 'group')
            ) {
                throw new Error('Remote grids require paging without grouping');
            }
            options.onStart(snapshot);
            const result = await load(snapshot, current.signal);
            if (current.signal.aborted) {
                return;
            }
            const summaries = validateGridResult(result, snapshot, options.rowKey(), options.columns());
            const page = Math.max(1, Math.ceil(result.total / snapshot.query.pageSize));
            if (snapshot.query.page > page) {
                if (isCorrection) {
                    throw new Error('Grid total changed again during page correction');
                }
                correction = JSON.stringify({ ...snapshot, query: { ...snapshot.query, page } });
                options.correctPage(page);
                // 接受纠正会触发新的读取并中止本次请求；父级拒绝时不能把越界页当作空数据。
                await nextTick();
                if (!current.signal.aborted) {
                    correction = undefined;
                    throw new Error('Grid page correction was not accepted');
                }
                return;
            }
            remote.value = { rows: result.rows, total: result.total, summaries, groups: [] };
            options.onLoaded(result);
        } catch (error) {
            if (!current.signal.aborted) {
                loadFailure.value = { error };
                options.onError(error);
            }
        } finally {
            if (controller === current) {
                isLoading.value = false;
            }
        }
    }
    // 列标题、宽度和选择变化不改变请求签名。
    watch([options.load, () => options.load() && JSON.stringify(request.value)], () => void reload(), {
        immediate: true,
    });
    onDeactivated(() => {
        isActive = false;
        cancel();
    });
    onBeforeUnmount(() => {
        isActive = false;
        cancel();
    });
    onActivated(() => {
        if (!isActive) {
            isActive = true;
            if (!remote.value && !loadFailure.value) {
                void reload();
            }
        }
    });
    const data = computed(() => local.value ?? remote.value ?? empty);
    return { request, data, local, reload, isLoading, loadFailure };
}
