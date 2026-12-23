import type { TrafficCounts } from '@prism/domain';

export const traffic: TrafficCounts[] = [
    { visits: 6580, visitors: 3860, orders: 485, revenue: 82260 },
    { visits: 9720, visitors: 5240, orders: 676, revenue: 90650 },
    { visits: 8380, visitors: 4310, orders: 630, revenue: 109820 },
    { visits: 11550, visitors: 7260, orders: 740, revenue: 122380 },
    { visits: 7950, visitors: 5240, orders: 668, revenue: 106690 },
    { visits: 8700, visitors: 4720, orders: 645, revenue: 101430 },
    { visits: 10850, visitors: 6990, orders: 786, revenue: 132660 },
    { visits: 7260, visitors: 3820, orders: 534, revenue: 101630 },
    { visits: 10620, visitors: 6320, orders: 771, revenue: 125940 },
    { visits: 8580, visitors: 4850, orders: 625, revenue: 103560 },
    { visits: 13250, visitors: 8100, orders: 960, revenue: 156950 },
    { visits: 9460, visitors: 5760, orders: 705, revenue: 112580 },
    { visits: 11420, visitors: 6930, orders: 901, revenue: 111480 },
    { visits: 12846, visitors: 7532, orders: 864, revenue: 128640 },
];

// 只补齐 14 天对比所需的前一期，最近两周仍与工作台共用数据。
const priorSample: TrafficCounts[] = [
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

export const trafficHistory = [...priorSample, ...traffic];
