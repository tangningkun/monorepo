<script setup lang="ts">
import { useI18n } from '../i18n';
import { computed, nextTick, watch } from 'vue';
import type { ControlSize } from '../core/types';
import { pageWindow, positiveInteger } from '../core/numbers';
import { useBoundValue } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const DEFAULT_PAGE_SIZE = 20;

const { t } = useI18n();
const props = withDefaults(
    defineProps<{
        total: number;
        page?: number;
        pageSize?: number;
        defaultPage?: number;
        defaultPageSize?: number;
        pageSizes?: readonly number[];
        disabled?: boolean;
        size?: ControlSize;
    }>(),
    { pageSizes: () => [10, 20, 50, 100] },
);
const emit = defineEmits<{
    'update:page': [page: number];
    'update:pageSize': [pageSize: number];
    change: [state: { page: number; pageSize: number }];
}>();
const pageModel = useBoundValue('page', () => props.page, props.defaultPage, 1);
const pageSizeModel = useBoundValue('pageSize', () => props.pageSize, props.defaultPageSize, DEFAULT_PAGE_SIZE);
const pageSize = computed(() => positiveInteger(pageSizeModel.value.value, DEFAULT_PAGE_SIZE));
const pageSizeOptions = computed(() =>
    [...new Set([...props.pageSizes.filter((size) => positiveInteger(size, 0)), pageSize.value])].sort((a, b) => a - b),
);
const paginationRange = computed(() => pageWindow(pageModel.value.value, props.total, pageSize.value));
watch(
    () => [pageModel.value.value, paginationRange.value.current] as const,
    ([actualPage, correctedPage]) => {
        if (actualPage !== correctedPage && pageModel.set(correctedPage)) {
            emit('update:page', correctedPage);
        }
    },
    { immediate: true },
);
function changePage(nextPage: number, nextPageSize = pageSize.value) {
    if (props.disabled || (nextPage === paginationRange.value.current && nextPageSize === pageSize.value)) {
        return;
    }
    if (pageSizeModel.set(nextPageSize)) {
        emit('update:pageSize', nextPageSize);
    }
    if (pageModel.set(nextPage)) {
        emit('update:page', nextPage);
    }
    emit('change', { page: nextPage, pageSize: nextPageSize });
}
function handlePageSizeChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    changePage(1, Number(select.value));
    nextTick(() => {
        select.value = String(pageSize.value);
    });
}
</script>

<template>
    <nav class="sys-ui-pagination" :aria-label="t('ui.pagination.label')" :data-size="size">
        <slot name="total" :total="total"
            ><span>{{ t('ui.pagination.total', { count: total }, total) }}</span></slot
        >
        <select
            v-if="pageSizes.length"
            :aria-label="t('ui.pagination.size')"
            :disabled="disabled || !paginationRange.count"
            :value="pageSize"
            @change="handlePageSizeChange"
        >
            <option v-for="pageSizeOption in pageSizeOptions" :key="pageSizeOption" :value="pageSizeOption">
                {{ t('ui.pagination.perPage', { count: pageSizeOption }) }}
            </option>
        </select>
        <div class="pages">
            <button
                type="button"
                :aria-label="t('ui.pagination.previous')"
                :disabled="disabled || paginationRange.current <= 1"
                @click="changePage(paginationRange.current - 1)"
            >
                <sys-ui-icon name="right" class="previous" size="sm" />
            </button>
            <button
                v-for="pageNumber in paginationRange.pages"
                :key="pageNumber"
                type="button"
                :disabled="disabled"
                :aria-current="paginationRange.current === pageNumber ? 'page' : undefined"
                :aria-label="t('ui.pagination.page', { page: pageNumber })"
                @click="changePage(pageNumber)"
            >
                {{ pageNumber }}
            </button>
            <button
                type="button"
                :aria-label="t('ui.pagination.next')"
                :disabled="disabled || paginationRange.current >= paginationRange.count"
                @click="changePage(paginationRange.current + 1)"
            >
                <sys-ui-icon name="right" size="sm" />
            </button>
        </div>
    </nav>
</template>

<style scoped lang="scss">
.sys-ui-pagination,
.pages {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    color: var(--m-secondary);
    font-variant-numeric: tabular-nums;
}

.sys-ui-pagination {
    gap: 12px;

    button,
    select {
        display: inline-grid;
        place-items: center;
        min-width: var(--sys-ui-height);
        height: var(--sys-ui-height);
        padding-inline: 6px;
        border-radius: var(--m-radius-md);
    }

    select {
        background: var(--m-input);
        border: 1px solid var(--m-outline);
    }

    button:hover:not(:disabled),
    button[aria-current] {
        background: var(--m-soft);
        color: var(--m-primary);
        font-weight: var(--m-weight-semibold);
    }
}

.previous {
    transform: rotate(180deg);
}
</style>
