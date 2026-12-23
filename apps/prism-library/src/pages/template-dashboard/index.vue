<script setup lang="ts">
import { computed, onActivated, onDeactivated, onScopeDispose, ref, useId, watch } from 'vue';
import {
    Alert as AAlert,
    Button as AButton,
    Empty as AEmpty,
    Select as ASelect,
    Statistic as AStatistic,
} from 'ant-design-vue';
import { comparePeriods, dailyReport, type ReportRow, type TrafficDay } from '@prism/domain';
import { createQuery, PrismDataGrid, useI18n, type GridColumn } from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

type Source = 'normal' | 'zero' | 'short' | 'empty';
type Days = 1 | 2;
const { locale } = useI18n();
/** 本地化报表界面；统计和日期键不随语言切换。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const sourceId = useId();
const previous: TrafficDay[] = [
    { date: '2026-12-01', visits: 20, visitors: 12, orders: 1, revenue: 40 },
    { date: '2026-12-02', visits: 30, visitors: 21, orders: 1, revenue: 70 },
];
const current: TrafficDay[] = [
    { date: '2026-12-03', visits: 10, visitors: 8, orders: 2, revenue: 100 },
    { date: '2026-12-04', visits: 90, visitors: 60, orders: 3, revenue: 300 },
];
const samples: Record<Source, TrafficDay[]> = {
    normal: [...previous, ...current],
    zero: [...previous.map(({ date }) => ({ date, visits: 0, visitors: 0, orders: 0, revenue: 0 })), ...current],
    short: [current[1]],
    empty: [],
};
const source = ref<Source>('normal');
const days = ref<Days>(2);
const history = ref<TrafficDay[]>();
const busy = ref(false);
const failed = ref(false);
const query = createQuery();
let pending: AbortController | undefined;
const period = computed(() =>
    history.value && history.value.length >= 2 * days.value ? comparePeriods(history.value, days.value) : undefined,
);
const report = computed(() => dailyReport(period.value?.current ?? history.value?.slice(-days.value) ?? [], null));
const numbers = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }));
const percentage = computed(
    () =>
        new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero' }),
);
const metricNames = computed(() => ({
    visits: label('访问量', 'Visits'),
    visitors: label('独立访客（按日累计）', 'Daily unique visitors, summed'),
    orders: label('订单数', 'Orders'),
    revenue: label('成交金额（元）', 'Revenue (CNY)'),
}));
const activeDate = ref<string>();
const peak = computed(() => Math.max(1, ...report.value.rows.map(({ visits }) => visits)));
const columns = computed<GridColumn<ReportRow>[]>(() => [
    { id: 'date', field: 'date', title: label('日期', 'Date'), width: 125 },
    { id: 'visits', field: 'visits', title: metricNames.value.visits, width: 95, align: 'right' },
    { id: 'orders', field: 'orders', title: metricNames.value.orders, width: 95, align: 'right' },
    { id: 'revenue', field: 'revenue', title: metricNames.value.revenue, width: 130, align: 'right' },
    {
        id: 'orderRate',
        field: 'orderRate',
        title: label('下单率', 'Order rate'),
        width: 100,
        align: 'right',
        format: (value) => (value === null ? '—' : `${numbers.value.format(value)}%`),
    },
    {
        id: 'averageOrder',
        field: 'averageOrder',
        title: label('客单价（元）', 'Average order (CNY)'),
        width: 125,
        align: 'right',
        format: (value) => (value === null ? '—' : numbers.value.format(value)),
    },
]);
const inspected = computed(
    () => report.value.rows.find(({ date }) => date === activeDate.value) ?? report.value.rows.at(-1),
);

/** 终止当前读取，不清除最近一次成功的同源数据。 */
function cancel() {
    pending?.abort();
    pending = undefined;
    busy.value = false;
}

/** 刷新失败仅标记错误；更换数据源时才清空上一组数据。 */
async function read() {
    if (pending) {
        return;
    }
    const snapshot = samples[source.value];
    const controller = (pending = new AbortController());
    failed.value = false;
    busy.value = true;
    try {
        await wait(controller.signal);
        history.value = snapshot;
    } catch {
        if (!controller.signal.aborted) {
            failed.value = true;
        }
    } finally {
        if (pending === controller) {
            pending = undefined;
            busy.value = false;
        }
    }
}

/** 更换样本时不继续显示上一来源的指标。 */
function switchSource() {
    cancel();
    history.value = undefined;
    activeDate.value = undefined;
    void read();
}
watch(source, switchSource, { immediate: true, flush: 'sync' });
onDeactivated(cancel);
onScopeDispose(cancel);
onActivated(() => {
    if (!history.value && !failed.value) {
        void read();
    }
});

/** 恢复完整样本、两天周期和初始趋势读数。 */
function restore() {
    failNext.value = false;
    days.value = 2;
    if (source.value === 'normal') {
        switchSource();
    } else {
        source.value = 'normal';
    }
}
</script>

<template>
    <article id="template-dashboard" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('仪表盘', 'Dashboard')"
            :description="
                label(
                    '本期和上期取相邻且不重叠的日期，同一组样本驱动指标、趋势和明细。',
                    'Current and previous periods are adjacent and never overlap. The same sample drives the metrics, trend, and daily rows.',
                )
            "
            @reset="restore"
        />
        <section class="m-card grid min-w-0 gap-3 p-4">
            <div class="flex flex-wrap items-center gap-2">
                <label :for="sourceId" class="sr-only">{{ label('样本来源', 'Sample source') }}</label>
                <a-select
                    :id="sourceId"
                    v-model:value="source"
                    class="w-full max-w-65"
                    :options="[
                        { value: 'normal', label: label('完整样本', 'Complete sample') },
                        { value: 'zero', label: label('零基线样本', 'Zero baseline sample') },
                        { value: 'short', label: label('历史不足样本', 'Short history sample') },
                        { value: 'empty', label: label('空样本', 'Empty sample') },
                    ]"
                />
                <div role="group" :aria-label="label('统计周期', 'Reporting period')" class="flex flex-wrap gap-2">
                    <a-button :aria-pressed="days === 1" :type="days === 1 ? 'primary' : 'default'" @click="days = 1">{{
                        label('近 1 天', 'Last 1 day')
                    }}</a-button>
                    <a-button :aria-pressed="days === 2" :type="days === 2 ? 'primary' : 'default'" @click="days = 2">{{
                        label('近 2 天', 'Last 2 days')
                    }}</a-button>
                </div>
                <a-button :loading="busy" @click="read">{{ label('刷新数据', 'Refresh data') }}</a-button>
            </div>
            <a-alert
                v-if="failed"
                type="error"
                show-icon
                :message="label('数据刷新失败，可重试', 'Refresh failed. Try again.')"
            >
                <template #action
                    ><a-button size="small" @click="read">{{ label('重试刷新', 'Retry refresh') }}</a-button></template
                >
            </a-alert>
            <p v-if="busy && !history" role="status">{{ label('正在读取指标', 'Loading metrics') }}</p>
            <a-empty
                v-if="history && !history.length"
                :description="label('当前样本没有数据', 'This sample has no data')"
            />
            <a-alert
                v-else-if="history && !period"
                type="info"
                show-icon
                :message="
                    label(
                        '历史不足两个完整周期，仅显示现有日期',
                        'Two complete periods are required. Showing the days available.',
                    )
                "
            />
            <template v-else-if="period">
                <p class="wrap-anywhere text-(--m-secondary)">
                    {{ label('上期', 'Previous') }} · {{ period.previous[0].date }} – {{ period.previous.at(-1)?.date }}
                </p>
                <a-alert
                    v-if="period.cards.every(({ priorTotal }) => priorTotal === 0)"
                    type="info"
                    :message="
                        label('上期基线为零，不计算环比', 'Previous totals are zero; no period change is calculated')
                    "
                />
            </template>
        </section>
        <template v-if="report.rows.length">
            <div class="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
                <section
                    v-for="(name, key) in metricNames"
                    :key="key"
                    class="m-card min-w-0 p-3 wrap-anywhere"
                    :aria-label="name"
                >
                    <a-statistic :title="name" :value="numbers.format(report.totals[key])" />
                    <p
                        v-for="card in period?.cards.filter((item) => item.key === key)"
                        :key="card.key"
                        class="text-(--m-secondary)"
                    >
                        {{ label('上期', 'Previous') }} {{ numbers.format(card.priorTotal) }} ·
                        {{ card.change === null ? '—' : percentage.format(card.change) }}
                    </p>
                </section>
                <a-statistic
                    class="m-card p-3"
                    :title="label('下单率', 'Order rate')"
                    :value="report.totals.orderRate === null ? '—' : `${numbers.format(report.totals.orderRate)}%`"
                />
                <a-statistic
                    class="m-card p-3"
                    :title="label('客单价（元）', 'Average order (CNY)')"
                    :value="report.totals.averageOrder === null ? '—' : numbers.format(report.totals.averageOrder)"
                />
            </div>
            <section class="m-card grid min-w-0 gap-3 p-4" :aria-label="label('访问趋势', 'Visit trend')">
                <h2 class="m-title">{{ label('访问趋势', 'Visit trend') }}</h2>
                <p class="wrap-anywhere text-(--m-secondary)">
                    {{ label('本期', 'Current') }} · {{ report.rows[0].date }} – {{ report.rows.at(-1)?.date }}
                </p>
                <div class="grid gap-3" role="group" :aria-label="label('逐日访问量', 'Daily visits')">
                    <div
                        v-for="row in report.rows"
                        :key="row.date"
                        class="grid min-w-0 grid-cols-[minmax(0,8rem)_minmax(0,1fr)] items-center gap-2"
                    >
                        <a-button
                            size="small"
                            :aria-pressed="inspected?.date === row.date"
                            :aria-label="`${row.date} · ${numbers.format(row.visits)}`"
                            @click="activeDate = row.date"
                            >{{ row.date.slice(5) }} · {{ numbers.format(row.visits) }}</a-button
                        >
                        <div class="h-3 overflow-hidden rounded-full bg-(--m-line)" aria-hidden="true">
                            <div
                                class="h-full rounded-full bg-(--m-primary)"
                                :style="{ width: `${(row.visits / peak) * 100}%` }"
                            />
                        </div>
                    </div>
                </div>
                <output v-if="inspected"
                    >{{ inspected.date }} · {{ numbers.format(inspected.visits) }}
                    {{ label('次访问', 'visits') }}</output
                >
            </section>
            <prism-data-grid
                :query="query"
                :rows="report.rows"
                :columns="columns"
                row-key="date"
                :paging="false"
                :column-chooser="false"
            />
        </template>
    </article>
</template>
