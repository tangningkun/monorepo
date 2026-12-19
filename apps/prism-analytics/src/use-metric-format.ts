import { useI18n } from '@prism/ui';
import type { ReportRow } from './analytics';

export function useMetricFormat() {
    const { n } = useI18n();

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
