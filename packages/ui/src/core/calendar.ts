import { isCalendarDay, type CalendarLimits } from '@prism/utils';

export type DateValue = string | [string, string] | null;

type Selection = { start: string } | { value: Exclude<DateValue, null> };

/** 校验日期选择；区间模式先记录起点，第二次选择后按日期顺序提交。 */
export function pickDate(day: string, range: boolean, start: string | null, limits: CalendarLimits): Selection | null {
    /** 起点和终点都必须是区间内真实存在的公历日。 */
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
