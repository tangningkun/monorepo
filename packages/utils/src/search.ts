/** 规范化检索词，仅忽略首尾空白与大小写，保留词间空格。 */
export function normalizeSearch(text: string) {
    return text.trim().toLowerCase();
}

/** 为一次筛选生成可复用的包含匹配函数。空关键词匹配全部；数值 0 不是空值。 */
export function createSearchMatcher(search: string) {
    const query = normalizeSearch(search);
    return (value: unknown) =>
        !query ||
        String(value ?? '')
            .toLowerCase()
            .includes(query);
}

export interface SearchOption {
    value: string | number;
    label: string;
    labelEn?: string;
}

/** 在中英文标签及业务键中匹配关键词；空查询复用输入，保留键类型、禁用状态和扩展字段。 */
export function filterOptions<T extends SearchOption>(options: readonly T[], search: string): readonly T[] {
    if (!search.trim()) {
        return options;
    }
    const matches = createSearchMatcher(search);
    return options.filter(({ label, labelEn, value }) => matches(label) || matches(labelEn) || matches(value));
}
