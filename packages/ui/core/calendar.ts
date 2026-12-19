export type DateValue = string | [string, string] | null;

type Limits = { min: string; max: string };
type Selection = { start: string } | { value: Exclude<DateValue, null> };

function formatDay(year: number, month: number, day: number) {
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function localDay(now: Date) {
    return formatDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// 只用 UTC 字段做公历进位，不把本地午夜转换成时间戳。setUTCFullYear 也保留 1–99 年。
function calendarDay(value: string) {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date;
}

function readDay(date: Date) {
    const year = date.getUTCFullYear();
    return year >= 1 && year <= 9999 ? formatDay(year, date.getUTCMonth() + 1, date.getUTCDate()) : null;
}

export function isCalendarDay(value: unknown): value is string {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && readDay(calendarDay(value)) === value;
}

export function dateLimits(min?: string, max?: string): Limits {
    return { min: isCalendarDay(min) ? min : '0001-01-01', max: isCalendarDay(max) ? max : '9999-12-31' };
}

export function clampDay(day: string, { min, max }: Limits) {
    return day < min ? min : day > max ? max : day;
}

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

export function pickDate(day: string, range: boolean, start: string | null, limits: Limits): Selection | null {
    const allowed = (value: string) => isCalendarDay(value) && value >= limits.min && value <= limits.max;
    if (!allowed(day)) {
        return null;
    }
    if (!range) {
        return { value: day };
    }
    if (start === null) {
        return { start: day };
    }
    if (!allowed(start)) {
        return null;
    }
    return { value: start <= day ? [start, day] : [day, start] };
}
