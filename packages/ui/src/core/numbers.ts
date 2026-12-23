export interface NumberConstraints {
    min?: number;
    max?: number;
    step?: number;
    precision?: number;
}

/** 按指定小数位舍入，位数限制在 0 到 100 之间；未指定时保留原值。 */
function rounded(value: number, precision?: number) {
    return precision === undefined ? value : Number(value.toFixed(Math.min(100, Math.max(0, precision))));
}

/** 解析十进制输入，舍入后检查上下限；空白返回 null，非法或越界返回 undefined，0 有效。 */
export function parseNumber(text: string, { min, max, precision }: NumberConstraints): number | null | undefined {
    const source = text.trim();
    if (!source) {
        return null;
    }
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(source)) {
        return undefined;
    }
    const value = rounded(Number(source), precision);
    if (!Number.isFinite(value) || (min !== undefined && value < min) || (max !== undefined && value > max)) {
        return undefined;
    }
    return value;
}

/** 计算步进所需的小数位数，数字以科学计数法表示时计入指数偏移。 */
function fractions(value: number) {
    const [base, exponent = '0'] = String(value).split('e');
    return Math.max(0, (base.split('.')[1]?.length ?? 0) - Number(exponent));
}

/** 从当前值或 0 按方向步进，舍入后限制在上下限内；步长非正、区间颠倒或结果非有限数时保留原值。 */
export function stepNumber(current: number | null, direction: 1 | -1, bounds: NumberConstraints) {
    const { min = -Infinity, max = Infinity, precision } = bounds;
    const step = bounds.step ?? 1;
    const start = current ?? 0;
    const next = rounded(start + direction * step, precision ?? Math.max(fractions(start), fractions(step)));
    const value = Math.max(min, Math.min(max, next));
    return step > 0 && min <= max && Number.isFinite(value) ? value : current;
}

/** 校验分页参数，只有正安全整数才直接采用，否则返回调用方的默认值。 */
export function positiveInteger(value: number, fallback: number) {
    return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

/** 将当前页限制在有效范围并生成最多五个连续页码；无数据时当前页为 1，页码列表为空。 */
export function pageWindow(page: number, total: number, pageSize: number) {
    const count = Math.ceil(positiveInteger(total, 0) / positiveInteger(pageSize, 20));
    const current = Math.max(1, Math.min(positiveInteger(page, 1), count));
    const first = Math.max(1, Math.min(current - 2, count - 4));
    const pages = Array.from({ length: Math.min(count, 5) }, (_, index) => first + index);
    return { current, count, pages };
}
