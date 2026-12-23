import type { TrafficCounts, TrafficDay } from '@prism/domain';
import { localDay, moveDay } from '@prism/utils';

export const dayOptions = [7, 14] as const;
export type PeriodDays = (typeof dayOptions)[number];

/** 为升序样本补齐截至本地当日的公历日期，不改变来源数据，也不擅自补齐对比期。 */
export function datedTraffic(samples: readonly TrafficCounts[], today = new Date()): TrafficDay[] {
    const end = localDay(today);
    return samples.map((row, index) => ({ ...row, date: moveDay(end, index + 1 - samples.length) }));
}
