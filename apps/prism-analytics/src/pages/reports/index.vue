<script setup lang="ts">
import { computed, ref } from 'vue';
import { RangePicker as ARangePicker, type RangePickerProps } from 'ant-design-vue/es/date-picker';
import AEmpty from 'ant-design-vue/es/empty';
import { storeToRefs } from '@prism/stores';
import { PrismDataGrid, useI18n, type GridColumn } from '@prism/ui';
import { dailyReport, type ReportRow } from '@prism/domain';
import { useAnalyticsStore } from '@/stores/analytics';
import { useMetricFormat } from '@/composables/use-metric-format';

const { t } = useI18n();
const { formatValue } = useMetricFormat();
const { history } = storeToRefs(useAnalyticsStore());
const from = computed(() => history.value[0]?.date);
const to = computed(() => history.value.at(-1)?.date);
/** 以报表已有的首末日为可选边界，按本地日期比较，避免时分秒排除端点。 */
const disabledDate: RangePickerProps['disabledDate'] = (day) => {
    const date = day.format('YYYY-MM-DD');
    return !from.value || !to.value || date < from.value || date > to.value;
};
const range = ref<[string, string] | undefined>(to.value ? [history.value.slice(-14)[0].date, to.value] : undefined);
const report = computed(() => dailyReport(history.value, range.value ?? null));
const measures = [
    { field: 'visits', title: 'total', column: 'visits', width: 108 },
    { field: 'visitors', title: 'visitorDays', column: 'visitors', width: 154 },
    { field: 'orders', title: 'orders', column: 'orders', width: 108 },
    { field: 'revenue', title: 'revenue', column: 'revenueColumn', width: 158 },
    { field: 'orderRate', title: 'orderRate', column: 'rateColumn', width: 154 },
    { field: 'averageOrder', title: 'averageOrder', column: 'averageColumn', width: 180 },
] as const;
const columns = computed<GridColumn<ReportRow>[]>(() => [
    { id: 'date', field: 'date', title: t('analytics.date'), width: 136, fixed: 'left', sortable: true },
    ...measures.map(({ field, column, width }) => ({
        id: field,
        field,
        title: t(`analytics.${column}`),
        width,
        align: 'right' as const,
        sortable: true,
        format: (value: number | null) => formatValue(value, field),
    })),
]);
</script>

<template>
    <a-empty v-if="!history.length" class="m-card" :description="t('analytics.empty')" />
    <section v-else class="pa-page grid min-w-0 grid-cols-1 gap-(--m-gap) tabular-nums">
        <header class="m-panel-heading pa-heading">
            <div>
                <h1>{{ t('analytics.reports') }}</h1>
                <p>{{ t('analytics.available', { from, to }) }}</p>
            </div>
            <div class="pa-range">
                <a-range-picker
                    v-model:value="range"
                    class="w-full"
                    value-format="YYYY-MM-DD"
                    allow-clear
                    :disabled-date="disabledDate"
                    :aria-label="t('analytics.range')"
                    :placeholder="[t('analytics.allDates'), t('analytics.allDates')]"
                />
            </div>
        </header>
        <div class="m-card pa-summary">
            <dl class="grid grid-cols-6 gap-[14px]" aria-live="polite">
                <div v-for="measure in measures" :key="measure.field">
                    <dt>{{ t(`analytics.${measure.title}`) }}</dt>
                    <dd>{{ formatValue(report.totals[measure.field], measure.field) }}</dd>
                </div>
            </dl>
            <p class="pa-note">{{ t('analytics.formulas') }} {{ t('analytics.visitorNote') }}</p>
        </div>
        <section class="m-card pa-detail">
            <prism-data-grid
                :rows="report.rows"
                row-key="date"
                :columns="columns"
                :default-query="{ pageSize: 14, sort: [{ column: 'date', direction: 'desc' }] }"
                :page-sizes="[7, 14, 28]"
                selection="multiple"
                allow-export
            >
                <template #toolbar
                    ><h2 class="m-title">{{ t('analytics.daily') }}</h2></template
                >
            </prism-data-grid>
        </section>
    </section>
</template>

<style scoped lang="scss">
.pa-range {
    width: min(100%, 22em);
}

.pa-summary {
    .pa-note {
        padding-top: 12px;
        margin-top: 12px;
        border-top: 1px solid var(--m-line);
    }
}

.pa-detail .m-title {
    margin-right: auto;
}

@media (width <= 1360px) {
    .pa-summary dl {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (width <= 620px) {
    .pa-summary dl {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .pa-detail .m-title {
        flex-basis: 100%;
    }
}
</style>
