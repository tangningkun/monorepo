export const traffic = [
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

export const metrics = [
    { key: 'visits', title: '今日访问量', icon: 'eye', tone: 'primary' },
    { key: 'visitors', title: '独立访客', icon: 'users', tone: 'teal' },
    { key: 'orders', title: '订单数量', icon: 'mdi:shopping-outline', tone: 'orange' },
    { key: 'revenue', title: '成交金额', icon: 'mdi:wallet-outline', tone: 'purple' },
] as const;
