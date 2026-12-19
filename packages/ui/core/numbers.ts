export interface NumberConstraints {
    min?: number;
    max?: number;
    step?: number;
    precision?: number;
}

function rounded(value: number, precision?: number) {
    return precision === undefined ? value : Number(value.toFixed(Math.min(100, Math.max(0, precision))));
}

// undefined 是非法文本，null 是主动清空，0 是有效输入。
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

function fractions(value: number) {
    const [base, exponent = '0'] = String(value).split('e');
    return Math.max(0, (base.split('.')[1]?.length ?? 0) - Number(exponent));
}

export function stepNumber(current: number | null, direction: 1 | -1, bounds: NumberConstraints) {
    const { min = -Infinity, max = Infinity, precision } = bounds;
    const step = bounds.step ?? 1;
    const start = current ?? 0;
    const next = rounded(start + direction * step, precision ?? Math.max(fractions(start), fractions(step)));
    const value = Math.max(min, Math.min(max, next));
    return step > 0 && min <= max && Number.isFinite(value) ? value : current;
}

export function positiveInteger(value: number, fallback: number) {
    return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}

export function pageWindow(page: number, total: number, pageSize: number) {
    const count = Math.ceil(positiveInteger(total, 0) / positiveInteger(pageSize, 20));
    const current = Math.max(1, Math.min(positiveInteger(page, 1), count));
    const first = Math.max(1, Math.min(current - 2, count - 4));
    const pages = Array.from({ length: Math.min(count, 5) }, (_, index) => first + index);
    return { current, count, pages };
}
