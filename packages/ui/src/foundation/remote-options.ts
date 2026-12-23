import { debounce, uniq } from '@prism/utils';
import { computed, getCurrentInstance, onActivated, onDeactivated, onScopeDispose, ref, shallowRef, watch } from 'vue';
import type { Option, OptionKey } from '../core/types';
import { usePagedQuery, type PageRequest, type PageResult } from './paged-query';

export interface OptionQuery extends PageRequest {
    keyword: string;
}
export interface RemoteOptions {
    load: (query: OptionQuery, signal: AbortSignal) => Promise<PageResult<Option>>;
    selected?: () => OptionKey | readonly OptionKey[] | null | undefined;
    resolve?: (keys: readonly OptionKey[], signal: AbortSignal) => Promise<readonly Option[]>;
    source?: () => unknown;
    pageSize?: number;
    debounceMs?: number;
}

/** 配合 Ant Select 的远程搜索使用。选中键由页面持有，回显标签不会混进查询结果。 */
export function useRemoteOptions(config: RemoteOptions) {
    const keyword = ref('');
    const waiting = ref(false);
    const pages = usePagedQuery<Option>(
        (request, signal) => config.load({ ...request, keyword: keyword.value }, signal),
        { pageSize: config.pageSize, appendBy: (item) => item.value },
    );
    const keys = computed<OptionKey[]>(() => {
        const value = config.selected?.();
        return value === undefined || value === null ? [] : typeof value === 'object' ? uniq(value) : [value];
    });
    const labels = shallowRef(new Map<OptionKey, Option>());
    const selected = computed(() =>
        keys.value.map((value) => labels.value.get(value) ?? { value, label: String(value) }),
    );
    const resolving = ref(false);
    const labelFailure = shallowRef<{ error: unknown }>();
    let lookup: AbortController | undefined;
    let active = true;
    const schedule = debounce(reload, config.debounceMs ?? 250);

    /** 只中断标签回填，不打断独立的搜索或追加请求。 */
    function stopLookup() {
        lookup?.abort();
        lookup = undefined;
        resolving.value = false;
    }
    /** 按选中顺序保留仍在用的标签。当前页已有的标签优先，未找到的键单独批量回填。 */
    async function resolveSelected() {
        stopLookup();
        labelFailure.value = undefined;
        const available = new Map(pages.items.value.map((option) => [option.value, option]));
        const retained = new Map<OptionKey, Option>();
        const missing: OptionKey[] = [];
        for (const key of keys.value) {
            const option = available.get(key) ?? labels.value.get(key);
            if (option) {
                retained.set(key, option);
            } else {
                missing.push(key);
            }
        }
        labels.value = retained;
        if (!active || !config.resolve || !missing.length) {
            return;
        }
        const current = new AbortController();
        lookup = current;
        resolving.value = true;
        try {
            const response = await config.resolve(missing, current.signal);
            if (current.signal.aborted) {
                return;
            }
            const found = new Map(response.map((item) => [item.value, item]));
            const next = new Map(labels.value);
            for (const key of missing) {
                const item = found.get(key);
                if (item && !next.has(key)) {
                    next.set(key, item);
                }
            }
            labels.value = next;
            if (next.size !== keys.value.length) {
                throw new Error('Missing selected options');
            }
        } catch (error) {
            if (!current.signal.aborted) {
                labelFailure.value = { error };
            }
        } finally {
            if (lookup === current) {
                lookup = undefined;
                resolving.value = false;
            }
        }
    }
    watch(keys, resolveSelected, { flush: 'sync' });
    watch(
        pages.items,
        (items) => {
            const next = new Map(labels.value);
            const wanted = new Set(keys.value);
            for (const item of items) {
                if (wanted.has(item.value)) {
                    next.set(item.value, item);
                }
            }
            labels.value = next;
            if (keys.value.length === next.size) {
                stopLookup();
                labelFailure.value = undefined;
            }
        },
        { flush: 'sync' },
    );

    /** 跳过防抖，从第一页重新读取当前关键词。 */
    function reload() {
        schedule.cancel();
        waiting.value = false;
        return pages.loadPage(1);
    }
    /** 关键词变化时立即取消旧读取并清除旧候选，仅延迟新请求的发出。 */
    function search(value: string) {
        const next = value.trim();
        if (next === keyword.value) {
            return;
        }
        keyword.value = next;
        pages.clear();
        if (config.debounceMs === 0 || !next) {
            return reload();
        }
        waiting.value = true;
        if (active) {
            schedule();
        }
    }
    /** 更换来源时隔离旧候选和标签缓存，选择是否重置由页面决定。 */
    function resetSource() {
        pages.clear();
        labels.value = new Map();
        keyword.value = '';
        void resolveSelected();
        void reload();
    }
    /** 暂停搜索定时器与标签回填，分页请求由分页协调器自身取消。 */
    function suspend() {
        active = false;
        schedule.cancel();
        stopLookup();
    }
    watch(config.source ?? (() => undefined), resetSource, { immediate: true, flush: 'sync' });
    if (getCurrentInstance()) {
        onDeactivated(suspend);
        onActivated(() => {
            if (!active) {
                active = true;
                if (waiting.value) {
                    void reload();
                }
                void resolveSelected();
            }
        });
    }
    onScopeDispose(suspend);
    return {
        keyword,
        options: pages.items,
        selected,
        resolving,
        labelFailure,
        resolveSelected,
        loading: computed(() => waiting.value || pages.loading.value),
        loadingMore: computed(() => pages.loading.value && pages.loaded.value),
        failure: pages.failure,
        hasMore: pages.hasMore,
        search,
        reload,
        nextPage: pages.nextPage,
        retry: pages.retry,
    };
}
