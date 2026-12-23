/** 将中文和英文说明组合为示例 API 共用的双语标签。 */
export function text(title: string, titleEn: string) {
    return { title, titleEn };
}

type Label = ReturnType<typeof text>;

/** 生成 API 表格条目，默认值可用字符串或双语标签表示。 */
export function entry(name: string, type: string, zh: string, en: string, fallback?: string | Label) {
    return { name, type, ...text(zh, en), fallback };
}

type Entry = ReturnType<typeof entry>;
export interface Example {
    component: string;
    usage: Label;
    props: Entry[];
    events: Entry[];
    slots: Entry[];
    methods?: Entry[];
    types?: Entry[];
}
