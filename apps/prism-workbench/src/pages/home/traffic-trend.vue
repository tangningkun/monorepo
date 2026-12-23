<script setup lang="ts">
import { computed, ref } from 'vue';
import AButton from 'ant-design-vue/es/button';
import AEmpty from 'ant-design-vue/es/empty';
import { useTraffic } from '@prism/domain/vue';
import { useI18n } from '@prism/ui';

const TREND_LINES = [
    { key: 'visits', color: 'var(--m-primary)' },
    { key: 'visitors', color: 'var(--m-teal)' },
] as const;
const DAY_OPTIONS = [7, 14] as const;
const AXIS_ROUNDING_STEP = 4_000;

const { t, n: formatNumber, locale } = useI18n();
const dateFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'numeric', day: 'numeric' }));
const selectedDays = ref<number>(DAY_OPTIONS[0]);
const traffic = useTraffic().slice(-Math.max(...DAY_OPTIONS));
const availableDays = DAY_OPTIONS.filter((days) => traffic.length >= days);
const peak = Math.max(1, ...traffic.map(({ visits, visitors }) => Math.max(visits, visitors)));
const axisMaximum = Math.ceil(peak / AXIS_ROUNDING_STEP) * AXIS_ROUNDING_STEP;
const axisTicks = Array.from({ length: 5 }, (_, index) => (axisMaximum * (4 - index)) / 4);
const trafficSeries = computed(() =>
    traffic.slice(-selectedDays.value).map((day, index) => {
        const date = new Date();
        date.setDate(date.getDate() - selectedDays.value + index + 1);
        return { ...day, date: dateFormatter.value.format(date), x: (index / (selectedDays.value - 1)) * 100 };
    }),
);

/** 触摸屏没有持续的 hover，点击日期后用焦点显示详情，失焦时自动收起。 */
function handleDayPointerDown(event: PointerEvent) {
    if (event.pointerType !== 'mouse') {
        (event.currentTarget as HTMLElement).focus({ preventScroll: true });
    }
}

/** 按 Escape 移出日期焦点，关闭悬浮读数。 */
function handleDayEscape(event: KeyboardEvent) {
    (event.currentTarget as HTMLElement).blur();
}

/** 按当前周期和共用坐标轴生成访问量或访客数的平滑曲线路径。 */
function buildTrendPath(key: (typeof TREND_LINES)[number]['key']) {
    const points = trafficSeries.value.map((day) => ({ x: day.x, y: 100 - (day[key] / axisMaximum) * 100 }));
    return points
        .map(({ x, y }, index) => {
            if (!index) {
                return `M${x},${y}`;
            }
            const previousPoint = points[index - 1];
            const midpointX = (x + previousPoint.x) / 2;
            return `C${midpointX},${previousPoint.y} ${midpointX},${y} ${x},${y}`;
        })
        .join(' ');
}
</script>

<template>
    <a-empty v-if="!availableDays.length" class="m-card" :description="t('trend.incomplete')" />
    <section v-else class="m-card trend">
        <header class="m-panel-heading">
            <h2 class="m-title">{{ t('trend.title') }}</h2>
            <div class="trend-switch flex">
                <a-button
                    v-for="days in availableDays"
                    :key="days"
                    type="text"
                    :aria-pressed="selectedDays === days"
                    @click="selectedDays = days"
                >
                    {{ t('trend.range', { days }) }}
                </a-button>
            </div>
        </header>
        <div class="trend-key">
            <span v-for="line in TREND_LINES" :key="line.key"
                ><i :style="{ background: line.color }"></i>{{ t(`trend.${line.key}`) }}</span
            >
        </div>
        <div class="trend-plot relative tabular-nums">
            <div v-for="(tick, index) in axisTicks" :key="tick" class="trend-tick" :style="{ top: `${index * 25}%` }">
                <span>{{ formatNumber(tick) }}</span>
            </div>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                    <linearGradient id="trend-fill" x2="0" y2="1">
                        <stop stop-color="var(--m-primary)" stop-opacity=".21" />
                        <stop offset="1" stop-color="var(--m-primary)" stop-opacity=".01" />
                    </linearGradient>
                </defs>
                <path :d="`${buildTrendPath('visits')} L100,100 H0 Z`" fill="url(#trend-fill)" />
                <path
                    v-for="line in TREND_LINES"
                    :key="line.key"
                    :d="buildTrendPath(line.key)"
                    :stroke="line.color"
                    stroke-width="2.5"
                    vector-effect="non-scaling-stroke"
                    fill="none"
                />
            </svg>
            <a-button
                v-for="(day, index) in trafficSeries"
                :key="index"
                type="text"
                class="trend-day"
                :style="{ left: `${day.x}%`, width: `${100 / (selectedDays - 1)}%` }"
                :aria-label="
                    t('trend.point', {
                        date: day.date,
                        visits: formatNumber(day.visits),
                        visitors: formatNumber(day.visitors),
                    })
                "
                @pointerdown="handleDayPointerDown"
                @keydown.esc.stop="handleDayEscape"
            >
                <span
                    v-if="
                        selectedDays === 7 ||
                        index === selectedDays - 1 ||
                        (index % 2 === 0 && index < selectedDays - 2)
                    "
                    class="trend-date"
                    :class="{ minor: index % (selectedDays === 7 ? 2 : 4) !== 0 && index !== selectedDays - 1 }"
                    >{{ day.date }}</span
                >
                <span class="trend-detail" :class="{ end: day.x > 50 }">
                    <strong>{{ day.date }}</strong>
                    <span v-for="line in TREND_LINES" :key="line.key" class="block">
                        {{ t(`trend.${line.key}`) }} {{ formatNumber(day[line.key]) }}
                    </span>
                </span>
            </a-button>
        </div>
    </section>
</template>

<style scoped lang="scss">
.trend-switch {
    padding: 3px;
    background: var(--m-bg);
    border-radius: var(--m-radius-md);
}

.trend-switch .ant-btn:not(:disabled) {
    height: auto;
    background: transparent;
    border: 0;
    font-size: var(--m-font-xs);
    color: var(--m-secondary);
    padding: 4px 10px;
    border-radius: var(--m-radius-sm);
}

.trend-switch .ant-btn[aria-pressed='true']:not(:disabled) {
    background: var(--m-surface);
    color: var(--m-primary);
    box-shadow: 0 1px 4px rgb(0 0 0 / 8%);
}

.trend-key,
.trend-key span {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--m-font-xs);
    color: var(--m-secondary);
}

.trend-key {
    gap: 18px;
    margin-top: 16px;
}

.trend-key i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
}

.trend-plot {
    height: 180px;
    margin: 24px 18px 30px 50px;
    color: var(--m-muted);
    font-size: var(--m-font-xxs);
}

.trend-tick,
.trend-plot svg {
    position: absolute;
    width: 100%;
}

.trend-tick {
    border-top: 1px dashed var(--m-line);
}

.trend-tick span {
    position: absolute;
    right: calc(100% + 10px);
    transform: translateY(-50%);
}

.trend-plot svg {
    height: 100%;
}

.trend-plot .trend-day.ant-btn {
    position: absolute;
    border: 0;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: left;
    background: transparent;
    height: 100%;
    transform: translateX(-50%);
}

.trend-plot svg + .trend-day,
.trend-day:last-child {
    max-width: 32px;
}

.trend-date {
    position: absolute;
    white-space: nowrap;
    left: 50%;
    transform: translateX(-50%);
    top: calc(100% + 10px);
}

.trend-day > .trend-detail {
    position: absolute;
    top: 5%;
    left: 50%;
    display: none;
    width: max-content;
    background: var(--m-surface);
    color: var(--m-text);
    font-size: var(--m-font-xs);
    padding: 10px 14px;
    box-shadow: var(--m-popup-shadow);
    border-radius: var(--m-radius-lg);
    pointer-events: none;
}

.trend-detail.end {
    right: 50%;
    left: auto;
}

.trend-plot .trend-day:is(:hover, :focus, :active) {
    z-index: 1;
    background: color-mix(in srgb, var(--m-primary) 5%, transparent);
}

.trend-day:is(:hover, :focus) .trend-detail {
    display: block;
}

@media (width <= 510px) {
    .trend-date.minor {
        display: none;
    }
}
</style>
