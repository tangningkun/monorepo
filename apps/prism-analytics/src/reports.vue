<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from '@prism/stores';
import { SysUiDataGrid, SysUiDatePicker, useI18n, type DateValue, type GridColumn } from '@prism/ui';
import { dailyReport, type ReportRow } from './analytics';
import { useAnalyticsStore } from './stores/analytics';
import { useMetricFormat } from './use-metric-format';

const { t } = useI18n();
const { formatValue } = useMetricFormat();
const { history } = storeToRefs(useAnalyticsStore());
const from = computed(() => history.value[0].date);
const to = computed(() => history.value[history.value.length - 1].date);
const range = ref<DateValue>([history.value[history.value.length - 14].date, to.value]);
const report = computed(() => dailyReport(history.value, range.value));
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
    <section class="pa-page">
        <header class="m-panel-heading pa-heading">
            <div>
                <h1>{{ t('analytics.reports') }}</h1>
                <p>{{ t('analytics.available', { from, to }) }}</p>
            </div>
            <div class="pa-range">
                <sys-ui-date-picker
                    v-model="range"
                    range
                    clearable
                    :min="from"
                    :max="to"
                    :aria-label="t('analytics.range')"
                    :placeholder="t('analytics.allDates')"
                />
            </div>
        </header>
        <div class="m-card pa-summary">
            <dl aria-live="polite">
                <div v-for="measure in measures" :key="measure.field">
                    <dt>{{ t(`analytics.${measure.title}`) }}</dt>
                    <dd>{{ formatValue(report.totals[measure.field], measure.field) }}</dd>
                </div>
            </dl>
            <p class="pa-note">{{ t('analytics.formulas') }} {{ t('analytics.visitorNote') }}</p>
        </div>
        <section class="m-card pa-detail">
            <sys-ui-data-grid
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
            </sys-ui-data-grid>
        </section>
    </section>
</template>
