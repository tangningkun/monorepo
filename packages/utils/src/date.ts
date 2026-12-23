import dayjs from 'dayjs';

const DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';
const DATE_FORMAT = 'YYYY-MM-DD';

/** 按本地时间格式化日期和时间，省略输入时取当前时间，默认精确到秒。 */
export function formatToDateTime(date?: dayjs.ConfigType, format = DATE_TIME_FORMAT): string {
    return dayjs(date).format(format);
}

/** 按本地日历格式化日期，省略日期时取今天，默认 YYYY-MM-DD。 */
export function formatToDate(date?: dayjs.ConfigType, format = DATE_FORMAT): string {
    return dayjs(date).format(format);
}

export const dateUtil = dayjs;
