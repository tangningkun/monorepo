export const metrics = [
    { key: 'visits', title: '今日访问量', icon: 'eye', tone: 'primary' },
    { key: 'visitors', title: '独立访客', icon: 'users', tone: 'teal' },
    { key: 'orders', title: '订单数量', icon: 'mdi:shopping-outline', tone: 'orange' },
    { key: 'revenue', title: '成交金额', icon: 'mdi:wallet-outline', tone: 'purple' },
] as const;

/** 单日流量按指标键汇总，成交金额的主单位为元。 */
export type TrafficCounts = Record<(typeof metrics)[number]['key'], number>;

/** 计算相对上期的变化比例；无基数时返回 null，不虚构增长率。 */
export function relativeChange(value: number, previous: number) {
    return previous === 0 ? null : (value - previous) / previous;
}

export type TrafficDay = TrafficCounts & { date: string };

/** 按指标键相加；空区间的各项总量均为零。 */
function sum(rows: readonly TrafficCounts[]) {
    const totals = { visits: 0, visitors: 0, orders: 0, revenue: 0 };
    for (const row of rows) {
        for (const { key } of metrics) {
            totals[key] += row[key];
        }
    }
    return totals;
}

/** 对比末尾两个相邻完整周期；不足时抛出 RangeError，不使用部分样本作基线。 */
export function comparePeriods<T extends TrafficCounts>(history: readonly T[], days: number) {
    if (!Number.isSafeInteger(days) || days < 1 || history.length < 2 * days) {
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

/** 从总量计算下单率（百分数）与客单价（元），分母为零时返回 null。 */
function measures({ visits, orders, revenue }: TrafficCounts) {
    return {
        orderRate: visits ? Math.round((orders * 10000) / visits) / 100 : null,
        averageOrder: orders ? Math.round((revenue * 100) / orders) / 100 : null,
    };
}

/** 按单日或含首尾的日期区间生成明细和汇总；传 null 时纳入全部历史。 */
export function dailyReport(history: readonly TrafficDay[], range: string | readonly [string, string] | null) {
    const [from, to] = typeof range === 'string' || range === null ? [range, range] : range;
    const rows = history
        .filter(({ date }) => (!from || date >= from) && (!to || date <= to))
        .map((row) => ({ ...row, ...measures(row) }));
    const totals = sum(rows);
    return { rows, totals: { ...totals, ...measures(totals) } };
}

export type ReportRow = ReturnType<typeof dailyReport>['rows'][number];
