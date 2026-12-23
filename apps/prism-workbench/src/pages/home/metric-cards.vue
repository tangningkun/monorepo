<script setup lang="ts">
import AEmpty from 'ant-design-vue/es/empty';
import { metrics, relativeChange } from '@prism/domain';
import { useTraffic } from '@prism/domain/vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { t, n: formatNumber } = useI18n();
const traffic = useTraffic();
const metricCards = traffic.length
    ? metrics.map((metric) => {
          const dailyValues = traffic.slice(-7).map((day) => day[metric.key]);
          const today = dailyValues[dailyValues.length - 1];
          const yesterday = dailyValues[dailyValues.length - 2];
          const change = yesterday === undefined ? null : relativeChange(today, yesterday);
          const minValue = Math.min(...dailyValues);
          const valueRange = Math.max(...dailyValues) - minValue || 1;
          const points = dailyValues
              .map((value, index) => `${index * 12},${24 - ((value - minValue) / valueRange) * 20}`)
              .join(' ');
          return { ...metric, today, change, points };
      })
    : [];
</script>

<template>
    <a-empty v-if="!metricCards.length" class="m-card" :description="t('metrics.empty')" />
    <section v-else class="metric-grid" :aria-label="t('metrics.label')">
        <article
            v-for="card in metricCards"
            :key="card.key"
            class="m-card metric"
            :style="{ '--tone': `var(--m-${card.tone})` }"
        >
            <header class="m-panel-heading">
                {{ t(`metrics.${card.key}`) }}
                <span><prism-icon :name="card.icon" size="lg" /></span>
            </header>
            <strong>{{ card.key === 'revenue' ? '¥' : '' }}{{ formatNumber(card.today) }}</strong>
            <footer>
                {{ t('metrics.change') }}
                <b v-if="card.change === null">—</b>
                <b v-else :class="{ falling: card.change < 0 }">
                    <prism-icon :name="card.change < 0 ? 'fall' : 'rise'" size="sm" />
                    {{
                        formatNumber(Math.abs(card.change), {
                            style: 'percent',
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                        })
                    }}
                </b>
                <svg width="72" height="28" viewBox="-1 0 74 28" aria-hidden="true">
                    <polyline
                        :points="card.points"
                        fill="none"
                        stroke="var(--tone)"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                </svg>
            </footer>
        </article>
    </section>
</template>

<style scoped lang="scss">
.metric-grid {
    display: grid;
    gap: var(--m-gap);
    grid-template-columns: repeat(4, minmax(0, 1fr));
}

.metric header {
    color: var(--m-secondary);
    font-weight: var(--m-weight-medium);
}

.metric header span {
    display: grid;
    width: 36px;
    height: 36px;
    place-items: center;
    border-radius: var(--m-radius-lg);
    color: var(--tone);
    background: color-mix(in srgb, var(--tone) 11%, transparent);
}

.metric strong {
    display: block;
    margin: 4px 0 6px;
    font-size: clamp(23px, 2.1vw, 32px);
    line-height: 1.4;
    font-weight: var(--m-weight-bold);
    letter-spacing: -0.6px;
}

.metric footer {
    white-space: nowrap;
}

.metric footer,
.metric b {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: var(--m-font-xs);
    color: var(--m-muted);
}

.metric b {
    gap: 1px;
    color: var(--m-teal);
    font-weight: var(--m-weight-semibold);
}

.metric .falling {
    color: var(--m-negative);
}

.metric footer > svg {
    margin-left: auto;
    min-width: 0;
}

@media (width <= 1050px) {
    .metric-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (width <= 500px) {
    .metric {
        padding: 12px;
    }

    .metric header {
        font-size: var(--m-font-sm);
        gap: 4px;
    }

    .metric header span {
        width: 28px;
        height: 28px;
        border-radius: var(--m-radius-md);
    }

    .metric footer > svg {
        display: none;
    }
}
</style>
