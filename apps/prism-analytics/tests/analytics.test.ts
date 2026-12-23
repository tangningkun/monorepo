import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from 'vue';
import { comparePeriods, dailyReport, relativeChange } from '@prism/domain';
import { trafficKey } from '@prism/domain/vue';
import { traffic, trafficHistory } from '@prism/mock';
import { installStores } from '@prism/stores';
import { datedTraffic } from '../src/features/traffic/model';
import { useAnalyticsStore } from '../src/stores/analytics';

const history = datedTraffic(trafficHistory, new Date(2026, 0, 5, 0, 15));
const handCalculated = [
    { visits: 10, visitors: 8, orders: 2, revenue: 100 },
    { visits: 90, visitors: 60, orders: 3, revenue: 300 },
];

test('同一挂载共享分析历史，重新挂载后重新创建样本', (t) => {
    /** 每个应用显式提供自己的数据源，不让 Store 从全局演示单例取数。 */
    const createTestStores = (samples = trafficHistory) => installStores(createApp({}).provide(trafficKey, samples));
    const first = createTestStores();
    t.after(first.dispose);
    const original = useAnalyticsStore(first.pinia);
    assert.equal(useAnalyticsStore(first.pinia).history, original.history);
    first.dispose();

    const samples = trafficHistory.map((row) => ({ ...row, visits: 0 }));
    const second = createTestStores(samples);
    t.after(second.dispose);
    const fresh = useAnalyticsStore(second.pinia);
    assert.notEqual(fresh.history, original.history);
    assert.equal(dailyReport(fresh.history, null).totals.visits, 0);
    assert.ok(dailyReport(original.history, null).totals.visits > 0);
    assert.equal(
        comparePeriods(fresh.history, 14).current.at(-1)?.date,
        dailyReport(fresh.history, null).rows.at(-1)?.date,
    );
});

test('仅为输入样本补日期，短序列不自动混入演示对比期', () => {
    const row = Object.freeze({ visits: 0, visitors: 0, orders: 0, revenue: 0 });
    const end = new Date(2024, 2, 1, 0, 5);
    assert.deepEqual(datedTraffic([], end), []);
    const days = datedTraffic([row, row], end);
    assert.deepEqual(
        days.map((day) => day.date),
        ['2024-02-29', '2024-03-01'],
    );
    assert.throws(() => comparePeriods(days, 7), RangeError);
});

test('近 7 天与前 7 天沿用共享数据，按选中指标计算日均、峰值和环比', () => {
    const { current, previous, cards } = comparePeriods(history, 7);
    assert.deepEqual(
        [...previous, ...current].map(({ date, ...row }) => row),
        traffic,
    );
    assert.deepEqual([previous[0].date, current[0].date, current[6].date], ['2025-12-23', '2025-12-30', '2026-01-05']);
    const visits = cards.find((card) => card.key === 'visits')!;
    assert.equal(visits.total, 73436);
    assert.equal(visits.priorTotal, 63730);
    assert.equal(visits.average, 10491);
    assert.equal(visits.peak.date, '2026-01-02');
    assert.equal(visits.peak.visits, 13250);
    assert.equal(visits.change, 9706 / 63730);
    assert.equal(cards.find((card) => card.key === 'revenue')?.total, 840780);
});

test('近 14 天不与补充的对比期重叠，跨闰日仍是两个完整周期', () => {
    const { current, previous, cards } = comparePeriods(datedTraffic(trafficHistory, new Date(2024, 2, 13)), 14);
    assert.deepEqual(
        [previous[0].date, previous[13].date, current[0].date],
        ['2024-02-15', '2024-02-28', '2024-02-29'],
    );
    assert.deepEqual(
        current.map(({ date, ...row }) => row),
        traffic,
    );
    assert.equal(cards.find((card) => card.key === 'visits')?.total, 137166);
    assert.equal(
        cards.find((card) => card.key === 'orders')?.priorTotal,
        previous.reduce((n, row) => n + row.orders, 0),
    );
    assert.throws(() => comparePeriods(current, 14), RangeError);
});

test('日期筛选包含两端，区间下单率和客单价按合计加权，保留可导出的数值', () => {
    const sample = datedTraffic(
        [
            { visits: 5, visitors: 4, orders: 1, revenue: 45 },
            ...handCalculated,
            { visits: 6, visitors: 5, orders: 2, revenue: 75 },
        ],
        new Date(2026, 0, 4),
    );
    const { rows, totals } = dailyReport(sample, ['2026-01-02', '2026-01-03']);
    assert.deepEqual(
        rows.map((day) => [day.date, day.orderRate, day.averageOrder]),
        [
            ['2026-01-02', 20, 50],
            ['2026-01-03', 3.33, 100],
        ],
    );
    assert.deepEqual(totals, { visits: 100, visitors: 68, orders: 5, revenue: 400, orderRate: 5, averageOrder: 80 });
    assert.equal(dailyReport(sample, ['2026-01-03', '2026-01-03']).totals.orders, 3);
    assert.equal(dailyReport(sample, null).rows.length, 4);
});

test('手算周期只对比相邻的两个完整周期，零订单和零成交基线不产生环比', () => {
    const empty = { visits: 0, visitors: 0, orders: 0, revenue: 0 };
    const samples = datedTraffic(
        [
            { ...empty, visits: 500 },
            { ...empty, visits: 50 },
            ...Array.from({ length: 11 }, () => empty),
            ...handCalculated,
        ],
        new Date(2026, 0, 15),
    );
    const { previous, current, cards } = comparePeriods(samples, 7);
    assert.equal(previous[0].date, '2026-01-02');
    assert.equal(current[0].date, '2026-01-09');
    assert.deepEqual(
        cards.map(({ key, total, priorTotal, change }) => [key, total, priorTotal, change]),
        [
            ['visits', 100, 50, 1],
            ['visitors', 68, 0, null],
            ['orders', 5, 0, null],
            ['revenue', 400, 0, null],
        ],
    );
    assert.throws(() => comparePeriods(samples.slice(-13), 7), RangeError);
});

test('没有基数时不产生无穷大或虚假百分比，有基数时区分零和下降', () => {
    const zero = { date: '2026-01-01', visits: 0, visitors: 0, orders: 0, revenue: 0 };
    const { rows, totals } = dailyReport([zero], null);
    assert.equal(rows[0].orderRate, null);
    assert.equal(totals.averageOrder, null);
    const noOrders = dailyReport([{ ...zero, visits: 10 }], null).totals;
    assert.equal(noOrders.orderRate, 0);
    assert.equal(noOrders.averageOrder, null);
    assert.equal(relativeChange(10, 0), null);
    assert.equal(relativeChange(0, 10), -1);
    assert.equal(relativeChange(10, 10), 0);
});
