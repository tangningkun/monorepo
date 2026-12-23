import { useI18n } from '@prism/ui';
import type { ReportRow } from '@prism/domain';

/** 概览和报表共享当前语言的指标格式，不改变统计与导出的原始数值。 */
export function useMetricFormat() {
    const { n } = useI18n();

    /** 金额按元、下单率按百分数传入；无基数时显示占位符，净变化可带正负号。 */
    function formatValue(value: number | null, key: Exclude<keyof ReportRow, 'date'>, signed = false) {
        if (value === null) {
            return '—';
        }
        if (key === 'orderRate') {
            return n(value / 100, { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
        const signDisplay = signed ? 'exceptZero' : 'auto';
        if (key === 'revenue' || key === 'averageOrder') {
            return n(value, {
                style: 'currency',
                currency: 'CNY',
                currencyDisplay: 'narrowSymbol',
                maximumFractionDigits: key === 'revenue' ? 0 : 2,
                signDisplay,
            });
        }
        return n(value, { signDisplay });
    }

    /** 将环比小数转换为带符号的百分比；无有效对比期时显示占位符。 */
    function formatChange(value: number | null) {
        return value === null
            ? '—'
            : n(value, {
                  style: 'percent',
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                  signDisplay: 'exceptZero',
              });
    }

    return { formatValue, formatChange };
}
