export interface CalendarLimits {
    min: string;
    max: string;
}

/** 将年月日补零为可按字典序比较的 YYYY-MM-DD 字符串。 */
function formatDay(year: number, month: number, day: number) {
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** 读取本地日期，用于今天和截止日判断，不转换为 UTC 时间。 */
export function localDay(now: Date) {
    return formatDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** 使用 UTC 字段完成公历进位，不偏移本地日期；setUTCFullYear 保留 1–99 年。 */
function calendarDay(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date;
}

/** 将公历运算结果转回日期字符串，超出 0001–9999 年时返回 null。 */
function readDay(date: Date) {
    const year = date.getUTCFullYear();
    return year >= 1 && year <= 9999 ? formatDay(year, date.getUTCMonth() + 1, date.getUTCDate()) : null;
}

/** 验证补零格式及实际公历日期，拒绝溢出至下一月的日期。 */
export function isCalendarDay(value: unknown): value is string {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && readDay(calendarDay(value)) === value;
}

/** 构造可选区间，缺失或无效的端点使用支持的最早或最晚日期。 */
export function dateLimits(min?: string, max?: string): CalendarLimits {
    return { min: isCalendarDay(min) ? min : '0001-01-01', max: isCalendarDay(max) ? max : '9999-12-31' };
}

/** 将已校验的日期限制在包含端点的区间内。 */
export function clampDay(day: string, { min, max }: CalendarLimits) {
    return day < min ? min : day > max ? max : day;
}

/** 按日或月移动合法日期，跨月优先保留原日，超出目标月份时取月末，再应用区间限制。 */
export function moveDay(day: string, amount: number, unit: 'day' | 'month' = 'day', limits = dateLimits()) {
    const date = calendarDay(day);
    if (unit === 'month') {
        const original = date.getUTCDate();
        date.setUTCMonth(date.getUTCMonth() + amount + 1, 0);
        date.setUTCDate(Math.min(original, date.getUTCDate()));
    } else {
        date.setUTCDate(date.getUTCDate() + amount);
    }
    return clampDay(readDay(date) ?? (amount < 0 ? limits.min : limits.max), limits);
}

/** 按周一开头生成六周月历；跨出支持年份的格子返回 null。 */
export function monthWeeks(day: string) {
    const cursor = calendarDay(day);
    cursor.setUTCDate(1);
    cursor.setUTCDate(1 - ((cursor.getUTCDay() + 6) % 7));
    return Array.from({ length: 6 }, () =>
        Array.from({ length: 7 }, () => {
            const value = readDay(cursor);
            cursor.setUTCDate(cursor.getUTCDate() + 1);
            return value;
        }),
    );
}
