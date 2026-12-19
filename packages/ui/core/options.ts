import type { Option } from './types';

/** 同时匹配双语名称和业务键；只过滤候选项，不修改选中值或键的类型。 */
export function filterOptions(options: readonly Option[], search: string): readonly Option[] {
    const query = search.trim().toLowerCase();
    if (!query) {
        return options;
    }
    return options.filter(
        ({ label, labelEn, value }) =>
            label.toLowerCase().includes(query) ||
            labelEn?.toLowerCase().includes(query) ||
            String(value).toLowerCase().includes(query),
    );
}
