import type { ShellModule } from './registry';

/** 为每个页面合并模块描述、各级中英文标题和路径，生成小写检索文本。 */
export function indexModule(module: ShellModule) {
    const groups = new Map(module.groups?.map((group) => [group.id, group]));
    return module.pages.map((page) => {
        const group = page.group ? groups.get(page.group) : undefined;
        const text = [
            module.title,
            module.titleEn,
            module.description,
            module.descriptionEn,
            group?.title,
            group?.titleEn,
            page.title,
            page.titleEn,
            page.path,
        ];
        return { module, page, group, text: text.join(' ').toLowerCase() };
    });
}

export type IndexedPage = ReturnType<typeof indexModule>[number];

/** 将查询转为小写并按空白分词，要求小写索引文本包含全部词，空查询匹配所有项。 */
export function matchesSearch(text: string, query: string) {
    return query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((word) => text.includes(word));
}

/** 只从当前授权在线目录解析缓存中的页面，不信任缓存的导航地址。 */
export function resolvePageKeys(index: readonly IndexedPage[], keys: readonly string[]) {
    const available = new Map(index.map((item) => [item.page.key, item]));
    return [...new Set(keys)].flatMap((key) => {
        const match = available.get(key);
        return match ? [match] : [];
    });
}
