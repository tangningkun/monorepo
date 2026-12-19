<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { storeToRefs } from '@prism/stores';
import { SysUiIcon, useI18n } from '@prism/ui';
import { comparePeriods, dayOptions, relativeChange, type PeriodDays } from './analytics';
import { useAnalyticsStore } from './stores/analytics';
import { useMetricFormat } from './use-metric-format';

const { t, locale } = useI18n();
const { formatValue, formatChange } = useMetricFormat();
const dateFormat = computed(
    () => new Intl.DateTimeFormat(locale.value, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }),
);
const shortDate = (date: string) => dateFormat.value.format(new Date(date));
const fillId = `pa-area-${useId()}`;
const { history } = storeToRefs(useAnalyticsStore());
const days = ref<PeriodDays>(7);
const metricIndex = ref(0);
const dayIndex = ref(days.value - 1);
const period = computed(() => comparePeriods(history.value, days.value));
const active = computed(() => period.value.cards[metricIndex.value]);
const metricTitle = computed(() => t(`analytics.${active.value.key}`));
const netChange = computed(() => active.value.total - active.value.priorTotal);

function selectPeriod(count: PeriodDays) {
    days.value = count;
    dayIndex.value = count - 1;
}

const chart = computed(() => {
    const { current, previous } = period.value;
    const { key } = active.value;
    const maximum = Math.max(1, ...current.concat(previous).map((day) => day[key]));
    const step = 10 ** Math.floor(Math.log10(maximum / 4)) / 2;
    const interval = Math.ceil(maximum / 4 / step) * step;
    const y = (value: number) => 100 - (value / interval) * 25;
    const points = current.map((day, index) => {
        const prior = previous[index];
        return {
            date: day.date,
            value: formatValue(day[key], key),
            priorDate: prior.date,
            priorValue: formatValue(prior[key], key),
            change: relativeChange(day[key], prior[key]),
            x: ((index + 0.5) / days.value) * 100,
            y: y(day[key]),
            priorY: y(prior[key]),
        };
    });
    const line = points.map(({ x, y }) => `${x},${y}`).join(' ');
    return {
        points,
        ticks: [4, 3, 2, 1, 0].map((factor) => factor * interval),
        line,
        area: `${points[0].x},100 ${line} ${points[points.length - 1].x},100`,
        priorLine: points.map(({ x, priorY }) => `${x},${priorY}`).join(' '),
    };
});
const selected = computed(() => chart.value.points[dayIndex.value]);
</script>

<template>
    <section class="pa-page" :style="{ '--pa-tone': `var(--m-${active.tone})` }">
        <header class="m-panel-heading pa-heading">
            <div>
                <h1>{{ t('analytics.title') }}</h1>
                <p>{{ t('analytics.sample', { date: history[history.length - 1].date }) }}</p>
            </div>
            <div class="pa-switch" role="group" :aria-label="t('analytics.range')">
                <button
                    v-for="count in dayOptions"
                    :key="count"
                    type="button"
                    :aria-pressed="days === count"
                    @click="selectPeriod(count)"
                >
                    {{ t('analytics.days', { count }) }}
                </button>
            </div>
        </header>

        <div class="pa-metrics" role="group" :aria-label="t('analytics.metrics')">
            <button
                v-for="(card, index) in period.cards"
                :key="card.key"
                type="button"
                class="m-card pa-metric"
                :style="{ '--pa-tone': `var(--m-${card.tone})` }"
                :aria-pressed="metricIndex === index"
                @click="metricIndex = index"
            >
                <span class="pa-label">
                    {{ t(`analytics.${card.key === 'visitors' ? 'visitorDays' : card.key}`) }}
                    <span><sys-ui-icon :name="card.icon" size="lg" /></span>
                </span>
                <strong>{{ formatValue(card.total, card.key) }}</strong>
                <span class="pa-comparison">
                    {{ t('analytics.versus') }}
                    <b class="pa-change" :class="{ 'pa-loss': card.change !== null && card.change < 0 }">
                        <sys-ui-icon v-if="card.change" :name="card.change < 0 ? 'fall' : 'rise'" size="sm" />
                        {{ formatChange(card.change) }}
                    </b>
                </span>
            </button>
        </div>

        <div class="pa-analysis">
            <section class="m-card pa-trend">
                <header class="m-panel-heading">
                    <h2 class="m-title">{{ t('analytics.trend', { metric: metricTitle }) }}</h2>
                    <router-link class="pa-reports-link" :to="{ name: 'reports' }">
                        {{ t('analytics.openReports') }}<sys-ui-icon name="arrow" size="sm" />
                    </router-link>
                </header>
                <div class="pa-legend">
                    <span
                        >{{ t('analytics.current') }} {{ shortDate(period.current[0].date) }} –
                        {{ shortDate(period.current[days - 1].date) }}</span
                    >
                    <span
                        >{{ t('analytics.previous') }} {{ shortDate(period.previous[0].date) }} –
                        {{ shortDate(period.previous[days - 1].date) }}</span
                    >
                </div>
                <div class="pa-chart" role="group" :aria-label="t('analytics.inspect')">
                    <div class="pa-axis" aria-hidden="true">
                        <span v-for="tick in chart.ticks" :key="tick">{{ formatValue(tick, active.key) }}</span>
                    </div>
                    <div class="pa-plot">
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                            <defs>
                                <linearGradient :id="fillId" x2="0" y2="1">
                                    <stop stop-color="var(--pa-tone)" stop-opacity=".2" />
                                    <stop offset="1" stop-color="var(--pa-tone)" stop-opacity=".01" />
                                </linearGradient>
                            </defs>
                            <line
                                v-for="(_, i) in chart.ticks"
                                :key="i"
                                x2="100"
                                :y1="i * 25"
                                :y2="i * 25"
                                stroke="var(--m-line)"
                                vector-effect="non-scaling-stroke"
                            />
                            <polygon :points="chart.area" :fill="`url(#${fillId})`" />
                            <polyline
                                :points="chart.priorLine"
                                stroke="var(--m-secondary)"
                                stroke-width="1.7"
                                stroke-dasharray="5 5"
                            />
                            <polyline :points="chart.line" stroke="var(--pa-tone)" stroke-width="2.5" />
                        </svg>
                        <button
                            v-for="(point, index) in chart.points"
                            :key="point.date"
                            type="button"
                            class="pa-point"
                            :style="{ '--pa-y': `${point.y}%`, '--pa-prior-y': `${point.priorY}%` }"
                            :aria-pressed="index === dayIndex"
                            :aria-label="t('analytics.point', { metric: metricTitle, ...point })"
                            @mouseenter="dayIndex = index"
                            @focus="dayIndex = index"
                            @click="dayIndex = index"
                        >
                            <time
                                v-if="days === 7 || index === days - 1 || (index % 2 === 0 && index < days - 2)"
                                :class="{ 'pa-minor': index !== days - 1 && index % (days === 7 ? 2 : 4) !== 0 }"
                                :datetime="point.date"
                                >{{ shortDate(point.date) }}</time
                            >
                        </button>
                    </div>
                </div>
                <dl class="pa-readout">
                    <div>
                        <dt>
                            {{ t('analytics.current') }} · <time :datetime="selected.date">{{ selected.date }}</time>
                        </dt>
                        <dd>{{ selected.value }}</dd>
                    </div>
                    <div>
                        <dt>
                            {{ t('analytics.previous') }} ·
                            <time :datetime="selected.priorDate">{{ selected.priorDate }}</time>
                        </dt>
                        <dd>{{ selected.priorValue }}</dd>
                    </div>
                    <div>
                        <dt>{{ t('analytics.versus') }}</dt>
                        <dd class="pa-change" :class="{ 'pa-loss': selected.change !== null && selected.change < 0 }">
                            {{ formatChange(selected.change) }}
                        </dd>
                    </div>
                </dl>
            </section>

            <aside class="m-card pa-insights">
                <h2 class="m-title"><sys-ui-icon :name="active.icon" />{{ t('analytics.insights') }}</h2>
                <dl>
                    <div>
                        <dt>{{ t('analytics.netChange') }}</dt>
                        <dd>{{ formatValue(netChange, active.key, true) }}</dd>
                        <dd>{{ t('analytics.priorTotal', { value: formatValue(active.priorTotal, active.key) }) }}</dd>
                    </div>
                    <div>
                        <dt>{{ t('analytics.average') }}</dt>
                        <dd>{{ formatValue(active.average, active.key) }}</dd>
                        <dd>
                            {{ t('analytics.priorAverage', { value: formatValue(active.priorAverage, active.key) }) }}
                        </dd>
                    </div>
                    <div>
                        <dt>{{ t('analytics.peak') }}</dt>
                        <dd>{{ formatValue(active.peak[active.key], active.key) }}</dd>
                        <dd>
                            <time :datetime="active.peak.date">{{ active.peak.date }}</time>
                        </dd>
                    </div>
                </dl>
            </aside>
        </div>
        <p v-if="active.key === 'visitors'" class="pa-note">{{ t('analytics.visitorNote') }}</p>
    </section>
</template>
