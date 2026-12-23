<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import AButton from 'ant-design-vue/es/button';
import AEmpty from 'ant-design-vue/es/empty';
import { storeToRefs } from '@prism/stores';
import { PrismIcon, useI18n } from '@prism/ui';
import { comparePeriods, relativeChange } from '@prism/domain';
import { dayOptions, type PeriodDays } from '@/features/traffic/model';
import { useAnalyticsStore } from '@/stores/analytics';
import { useMetricFormat } from '@/composables/use-metric-format';

const { t, locale } = useI18n();
const { formatValue, formatChange } = useMetricFormat();
const dateFormat = computed(
    () => new Intl.DateTimeFormat(locale.value, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }),
);
/** 按界面语言展示公历月日，固定 UTC 避免日期键受本地时差影响。 */
const shortDate = (date: string) => dateFormat.value.format(new Date(date));
const fillId = `pa-area-${useId()}`;
const { history } = storeToRefs(useAnalyticsStore());
const days = ref<PeriodDays>(dayOptions[0]);
const availablePeriods = computed(() => dayOptions.filter((count) => history.value.length >= 2 * count));
const metricIndex = ref(0);
const dayIndex = ref(days.value - 1);
const period = computed(() => comparePeriods(history.value, days.value));
const active = computed(() => period.value.cards[metricIndex.value]);
const metricTitle = computed(() => t(`analytics.${active.value.key}`));
const netChange = computed(() => active.value.total - active.value.priorTotal);

/** 切换到完整对比周期并将读数定位到该期末日。 */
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
    /** 把当前指标值映射为从图顶向下的百分比坐标，供两期折线共用。 */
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
    <a-empty v-if="!availablePeriods.includes(days)" class="m-card" :description="t('analytics.incomplete')">
        <router-link :to="{ name: 'reports' }">{{ t('analytics.openReports') }}</router-link>
    </a-empty>
    <section
        v-else
        class="pa-page grid min-w-0 grid-cols-1 gap-(--m-gap) tabular-nums"
        :style="{ '--pa-tone': `var(--m-${active.tone})` }"
    >
        <header class="m-panel-heading pa-heading">
            <div>
                <h1>{{ t('analytics.title') }}</h1>
                <p>{{ t('analytics.sample', { date: history[history.length - 1].date }) }}</p>
            </div>
            <div class="pa-switch flex gap-[3px]" role="group" :aria-label="t('analytics.range')">
                <a-button
                    v-for="count in availablePeriods"
                    :key="count"
                    type="text"
                    :aria-pressed="days === count"
                    @click="selectPeriod(count)"
                >
                    {{ t('analytics.days', { count }) }}
                </a-button>
            </div>
        </header>

        <div class="pa-metrics grid grid-cols-4 gap-(--m-gap)" role="group" :aria-label="t('analytics.metrics')">
            <a-button
                v-for="(card, index) in period.cards"
                :key="card.key"
                type="text"
                class="m-card pa-metric"
                :style="{ '--pa-tone': `var(--m-${card.tone})` }"
                :aria-pressed="metricIndex === index"
                @click="metricIndex = index"
            >
                <span class="pa-label">
                    {{ t(`analytics.${card.key === 'visitors' ? 'visitorDays' : card.key}`) }}
                    <span><prism-icon :name="card.icon" size="lg" /></span>
                </span>
                <strong>{{ formatValue(card.total, card.key) }}</strong>
                <span class="pa-comparison">
                    {{ t('analytics.versus') }}
                    <b class="pa-change" :class="{ 'pa-loss': card.change !== null && card.change < 0 }">
                        <prism-icon v-if="card.change" :name="card.change < 0 ? 'fall' : 'rise'" size="sm" />
                        {{ formatChange(card.change) }}
                    </b>
                </span>
            </a-button>
        </div>

        <div class="pa-analysis flex flex-wrap gap-(--m-gap)">
            <section class="m-card pa-trend flex flex-col">
                <header class="m-panel-heading">
                    <h2 class="m-title">{{ t('analytics.trend', { metric: metricTitle }) }}</h2>
                    <router-link class="pa-reports-link" :to="{ name: 'reports' }">
                        {{ t('analytics.openReports') }}<prism-icon name="arrow" size="sm" />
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
                <div class="pa-chart flex flex-1 gap-[10px]" role="group" :aria-label="t('analytics.inspect')">
                    <div class="pa-axis flex flex-col items-end justify-between leading-[0]" aria-hidden="true">
                        <span v-for="tick in chart.ticks" :key="tick">{{ formatValue(tick, active.key) }}</span>
                    </div>
                    <div class="pa-plot relative flex min-w-0 flex-1">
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
                        <a-button
                            v-for="(point, index) in chart.points"
                            :key="point.date"
                            type="text"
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
                        </a-button>
                    </div>
                </div>
                <dl class="pa-readout flex flex-wrap justify-between">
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

            <aside class="m-card pa-insights flex flex-col">
                <h2 class="m-title"><prism-icon :name="active.icon" />{{ t('analytics.insights') }}</h2>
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

<style scoped lang="scss">
.pa-switch {
    padding: 3px;
    background: var(--m-surface);
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);

    .ant-btn:not(:disabled) {
        height: auto;
        border: 0;
        min-height: var(--m-control-sm);
        padding: 4px 12px;
        color: var(--m-secondary);
        font-size: var(--m-font-sm);
        font-weight: var(--m-weight-medium);
        border-radius: var(--m-radius-md);

        &:is(:hover, :active) {
            color: var(--m-secondary);
            background: var(--m-hover);
        }

        &[aria-pressed='true'] {
            background: var(--m-soft);
            color: var(--m-primary);
        }
    }
}

.pa-page .pa-metric.ant-btn {
    height: auto;
    white-space: normal;
    font: inherit;
    color: inherit;
    background: var(--m-surface);
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius);
    text-align: left;
    padding: clamp(12px, 1.4vw, 20px);

    > span {
        display: flex;
    }

    &:is(:hover, :active) {
        color: inherit;
        background: var(--m-surface);
        border-color: var(--pa-tone);
    }

    &[aria-pressed='true'] {
        border-color: var(--pa-tone);
        box-shadow: inset 0 0 0 1px var(--pa-tone);
        background: color-mix(in srgb, var(--pa-tone) 4%, var(--m-surface));
    }

    strong {
        display: block;
        margin: 4px 0 6px;
        font-size: clamp(var(--m-font-title), 2.1vw, var(--m-font-metric));
        line-height: var(--m-line-height-heading);
        letter-spacing: -0.025em;
    }
}

.pa-label,
.pa-comparison,
.pa-legend,
.pa-legend span,
.pa-reports-link,
.pa-insights h2 {
    display: flex;
    align-items: center;
    gap: 6px;
}

.pa-label {
    justify-content: space-between;
    color: var(--m-secondary);
    font-weight: var(--m-weight-medium);

    span {
        display: grid;
        place-items: center;
        width: 2em;
        height: 2em;
        border-radius: var(--m-radius-md);
        color: var(--pa-tone);
        background: color-mix(in srgb, var(--pa-tone) 11%, transparent);
    }
}

.pa-comparison,
.pa-legend {
    flex-wrap: wrap;
    font-size: var(--m-font-xs);
    color: var(--m-secondary);
}

.pa-change {
    display: inline-flex;
    align-items: center;
    color: var(--m-teal);
    font-weight: var(--m-weight-semibold);

    &.pa-loss {
        color: var(--m-negative);
    }
}

.pa-trend {
    flex: 3 1 520px;
}

.pa-reports-link {
    min-height: var(--m-control-sm);
    font-size: var(--m-font-sm);
    font-weight: var(--m-weight-medium);

    &:hover {
        text-decoration: underline;
    }
}

.pa-legend {
    gap: 4px 18px;
    margin-top: 8px;

    span::before {
        content: '';
        width: 22px;
        border-top: 3px solid var(--pa-tone);
    }

    span + span::before {
        border-top: 2px dashed var(--m-secondary);
    }
}

.pa-chart {
    margin: 24px 0 44px;
    min-height: 216px;
    font-size: var(--m-font-xs);
    color: var(--m-secondary);
}

.pa-plot {
    svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
    }

    polyline {
        fill: none;
        stroke-linejoin: round;
        stroke-linecap: round;
        vector-effect: non-scaling-stroke;
    }
}

.pa-page .pa-plot .pa-point.ant-btn {
    height: auto;
    border: 0;
    padding: 0;
    font: inherit;
    color: inherit;
    background: transparent;
    transition: var(--m-transition-color);
    flex: 1;
    min-width: 0;
    border-radius: var(--m-radius-sm);

    &::before,
    &::after {
        content: '';
        position: absolute;
        top: var(--pa-y);
        left: 50%;
        width: 8px;
        height: 8px;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        border: 2px solid var(--pa-tone);
        background: var(--m-surface);
    }

    &::before {
        top: var(--pa-prior-y);
        border-color: var(--m-secondary);
        opacity: 0;
    }

    time {
        position: absolute;
        top: calc(100% + 8px);
        left: 50%;
        transform: translateX(-50%);
        white-space: nowrap;
    }

    &[aria-pressed='true'] {
        background: color-mix(in srgb, var(--pa-tone) 7%, transparent);
        color: var(--pa-tone);
        font-weight: var(--m-weight-semibold);

        &::before {
            opacity: 1;
        }

        &::after {
            width: 11px;
            height: 11px;
            background: var(--pa-tone);
            border-color: var(--m-surface);
            box-shadow: 0 0 0 2px var(--pa-tone);
        }
    }
}

.pa-readout {
    gap: 8px 14px;
    padding: 12px 16px;
    border-radius: var(--m-radius-lg);
    background: var(--m-bg);

    dt {
        font-size: var(--m-font-xs);
    }

    dt + dd {
        font-size: var(--m-font-xl);
    }

    div:first-child dd {
        color: var(--pa-tone);
    }
}

.pa-insights {
    flex: 1 1 220px;

    .m-icon {
        color: var(--pa-tone);
    }

    dl {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr));
        gap: 12px 20px;
        margin-top: 16px;
    }

    dl div {
        align-content: center;
        padding-top: 12px;
        border-top: 1px solid var(--m-line);
    }

    dd + dd {
        font-size: var(--m-font-xs);
        color: var(--m-secondary);
    }
}

@media (width <= 1080px) {
    .pa-metrics {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (width <= 620px) {
    .pa-chart {
        min-height: 176px;
    }

    .pa-minor {
        display: none;
    }

    .pa-point:last-child time {
        left: auto;
        right: 0;
        transform: none;
    }

    .pa-readout {
        padding: 10px;
        gap: 8px;
    }

    .pa-insights dl {
        display: block;
    }

    .pa-insights dl div {
        display: grid;
        grid-template-columns: 1fr auto;
        align-items: center;
        padding: 10px 0;
    }

    .pa-insights dd + dd {
        grid-column: 1 / -1;
    }
}
</style>
