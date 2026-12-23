/** 按指定地区格式化数量；缺失或非有限值显示占位符，不将其误算作零。 */
export function formatNumber(
    value: number | bigint | null | undefined,
    locale = 'zh-CN',
    options: Intl.NumberFormatOptions = {},
) {
    if (value === null || value === undefined || (typeof value === 'number' && !Number.isFinite(value))) {
        return '—';
    }
    return new Intl.NumberFormat(locale, options).format(value);
}

/** 按 ISO 4217 币种格式化主单位金额，例如 formatCurrency(12.5, 'USD', 'en-US')。 */
export function formatCurrency(
    value: number | bigint | null | undefined,
    currency = 'CNY',
    locale = 'zh-CN',
    options: Omit<Intl.NumberFormatOptions, 'style' | 'currency'> = {},
) {
    return formatNumber(value, locale, { ...options, style: 'currency', currency });
}
