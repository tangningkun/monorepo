import { metrics, traffic } from '@prism/mock';
import type { DateValue } from '@prism/ui';

export const dayOptions = [7, 14] as const;
export type PeriodDays = (typeof dayOptions)[number];
type Counts = (typeof traffic)[number];
export type TrafficDay = Counts & { date: string };

// 只补齐 14 天对比所需的前一期，最近两周仍与工作台共用数据。
const priorSample: Counts[] = [
    { visits: 7140, visitors: 4060, orders: 519, revenue: 92580 },
    { visits: 9630, visitors: 5640, orders: 717, revenue: 117670 },
    { visits: 8150, visitors: 4820, orders: 612, revenue: 103450 },
    { visits: 10480, visitors: 6320, orders: 826, revenue: 137120 },
    { visits: 9040, visitors: 5460, orders: 684, revenue: 119700 },
    { visits: 7680, visitors: 4510, orders: 575, revenue: 93440 },
    { visits: 10120, visitors: 6090, orders: 783, revenue: 129510 },
    { visits: 7850, visitors: 4720, orders: 602, revenue: 106570 },
    { visits: 10230, visitors: 5890, orders: 769, revenue: 130140 },
    { visits: 9260, visitors: 5480, orders: 681, revenue: 112890 },
    { visits: 12050, visitors: 7390, orders: 888, revenue: 145260 },
    { visits: 8560, visitors: 4910, orders: 635, revenue: 108920 },
    { visits: 10940, visitors: 6510, orders: 820, revenue: 134480 },
    { visits: 11360, visitors: 6970, orders: 839, revenue: 141130 },
];

export function datedTraffic(today = new Date()): TrafficDay[] {
    const samples = [...priorSample, ...traffic];
    // 以本地今天为末日，只按公历日期进退，避免时区和夏令时改变日期键。
    return samples.map((row, index) => {
        const day = today.getDate() - samples.length + index + 1;
        const date = new Date(Date.UTC(today.getFullYear(), today.getMonth(), day)).toISOString().slice(0, 10);
        return { date, ...row };
    });
}

function sum(rows: readonly Counts[]) {
    const totals = { visits: 0, visitors: 0, orders: 0, revenue: 0 };
    for (const row of rows) {
        for (const { key } of metrics) {
            totals[key] += row[key];
        }
    }
    return totals;
}

export function relativeChange(value: number, previous: number) {
    return previous === 0 ? null : (value - previous) / previous;
}

export function comparePeriods(history: readonly TrafficDay[], days: PeriodDays) {
    if (history.length < 2 * days) {
        throw new RangeError('Two complete periods are required');
    }
    const current = history.slice(-days);
    const previous = history.slice(-2 * days, -days);
    const totals = sum(current);
    const baseline = sum(previous);
    const cards = metrics.map((metric) => {
        const { key } = metric;
        const total = totals[key];
        const priorTotal = baseline[key];
        return {
            ...metric,
            total,
            priorTotal,
            change: relativeChange(total, priorTotal),
            average: Math.round(total / days),
            priorAverage: Math.round(priorTotal / days),
            peak: current.reduce((peak, row) => (row[key] > peak[key] ? row : peak)),
        };
    });
    return { current, previous, cards };
}

// CSV 读取原值；下单率按百分数存储，金额单位为元。区间指标由总量计算，不平均每日比率。
function measures({ visits, orders, revenue }: Counts) {
    return {
        orderRate: visits ? Math.round((orders * 10000) / visits) / 100 : null,
        averageOrder: orders ? Math.round((revenue * 100) / orders) / 100 : null,
    };
}

export function dailyReport(history: readonly TrafficDay[], range: DateValue) {
    const [from, to] = Array.isArray(range) ? range : [range, range];
    const rows = history
        .filter(({ date }) => (!from || date >= from) && (!to || date <= to))
        .map((row) => ({ ...row, ...measures(row) }));
    const totals = sum(rows);
    return { rows, totals: { ...totals, ...measures(totals) } };
}

export type ReportRow = ReturnType<typeof dailyReport>['rows'][number];
