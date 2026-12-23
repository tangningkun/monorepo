import { uniqBy } from '@prism/utils';
import { computed, getCurrentInstance, onActivated, onDeactivated, onScopeDispose, ref, shallowRef } from 'vue';

export interface PageRequest {
    page: number;
    pageSize: number;
    skip: number;
}
export interface PageResult<T> {
    items: readonly T[];
    hasMore: boolean;
}
export type PageLoader<T> = (request: PageRequest, signal: AbortSignal) => Promise<PageResult<T>>;

/** 对接只有 hasMore 的分页源。显式调用 loadPage 首读；传 appendBy 时只允许顺序追加并按键去重。 */
export function usePagedQuery<T>(
    load: PageLoader<T>,
    {
        pageSize = 20,
        appendBy,
    }: {
        pageSize?: number;
        appendBy?: (item: T) => string | number;
    } = {},
) {
    if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
        throw new RangeError('Invalid page size');
    }
    const result = shallowRef<PageResult<T> & { page: number }>();
    const page = computed(() => result.value?.page ?? 1);
    const items = computed(() => result.value?.items ?? []);
    const hasMore = computed(() => result.value?.hasMore ?? false);
    const loaded = computed(() => !!result.value);
    const loading = ref(false);
    const failure = shallowRef<{ page: number; error: unknown }>();
    let request: AbortController | undefined;
    let pendingPage: number | undefined;
    let active = true;

    /** 中止本次读取和待恢复的页码，保留最后一次成功的结果。 */
    function cancel() {
        request?.abort();
        request = undefined;
        pendingPage = undefined;
        loading.value = false;
    }
    /** 切换数据来源或撤权时清空旧记录、错误和在途读取，不自动发请求。 */
    function clear() {
        cancel();
        failure.value = undefined;
        result.value = undefined;
    }
    /** 读取指定页，失败不改变可见页；普通翻页遇到已删除的空末页时最多向前补查一次。 */
    async function loadPage(target = page.value) {
        if (!Number.isSafeInteger(target) || target < 1 || !Number.isSafeInteger((target - 1) * pageSize)) {
            throw new RangeError('Invalid page');
        }
        if (appendBy && target !== 1 && (target !== page.value + 1 || !hasMore.value)) {
            return;
        }
        cancel();
        pendingPage = target;
        failure.value = undefined;
        if (!active) {
            return;
        }
        const current = new AbortController();
        request = current;
        loading.value = true;
        try {
            for (let next = target; next >= target - 1; next--) {
                const response = await load({ page: next, pageSize, skip: (next - 1) * pageSize }, current.signal);
                if (current.signal.aborted) {
                    return;
                }
                if (
                    !Array.isArray(response.items) ||
                    response.items.length > pageSize ||
                    typeof response.hasMore !== 'boolean' ||
                    (!response.items.length && response.hasMore)
                ) {
                    throw new Error('Invalid page result');
                }
                if (!appendBy && next > 1 && !response.items.length) {
                    if (next === target) {
                        continue;
                    }
                    throw new Error('Page changed during correction');
                }
                const rows = appendBy
                    ? uniqBy(next === 1 ? response.items : [...items.value, ...response.items], appendBy)
                    : response.items;
                result.value = { page: next, items: rows, hasMore: response.hasMore };
                return;
            }
        } catch (error) {
            if (!current.signal.aborted) {
                failure.value = { page: target, error };
            }
        } finally {
            if (request === current) {
                request = undefined;
                pendingPage = undefined;
                loading.value = false;
            }
        }
    }
    /** 只重试上次失败的目标页，不按仍在展示的旧页重新计算。 */
    function retry() {
        if (failure.value && !loading.value) {
            return loadPage(failure.value.page);
        }
    }
    /** 在服务端明确还有数据时读取下一页，忽略重复的加载动作。 */
    function nextPage() {
        if (hasMore.value && !loading.value) {
            return loadPage(page.value + 1);
        }
    }
    if (getCurrentInstance()) {
        onDeactivated(() => {
            active = false;
            const target = pendingPage;
            cancel();
            pendingPage = target;
        });
        onActivated(() => {
            active = true;
            if (pendingPage !== undefined && !request) {
                void loadPage(pendingPage);
            }
        });
    }
    onScopeDispose(() => {
        active = false;
        cancel();
    });
    return { items, page, hasMore, loaded, loading, failure, loadPage, nextPage, retry, clear, cancel };
}
