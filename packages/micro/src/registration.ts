/** 仅描述菜单层级，不改变页面地址。order 越小越靠前，相同时按声明顺序。 */
export interface PageGroup {
    id: string;
    title: string;
    titleEn?: string;
    icon?: string;
    order?: number;
}

/** 页面 ID 在应用内唯一且不随翻译变化；path 是相对于挂载前缀的静态路径。 */
export interface PublicPage extends PageGroup {
    path: string;
    group?: string;
}

export interface PageCatalog {
    defaultId: string;
    groups?: readonly PageGroup[];
    pages: readonly PublicPage[];
}

/** 可序列化的应用注册信息。宿主独占部署地址、路由前缀、应用顺序和启停权限。 */
export interface ApplicationRegistration {
    name: string;
    title: string;
    titleEn?: string;
    description: string;
    descriptionEn?: string;
    icon?: string;
    catalog?: PageCatalog;
}

/** 不改写原清单；顺序相同使用稳定排序，不能让网络完成时间决定展示顺序。 */
export function sortByOrder<T extends { order?: number }>(items: readonly T[]) {
    return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** 独立站与宿主采用同一菜单顺序：直属页面在前，随后按组及组内的 order 排列。 */
export function pageSections<T extends { group?: string; order?: number }>(
    pages: readonly T[],
    groups: readonly PageGroup[] = [],
) {
    const ordered = sortByOrder(pages);
    return [undefined, ...sortByOrder(groups)]
        .map((group) => ({ group, pages: ordered.filter((page) => page.group === group?.id) }))
        .filter((section) => section.pages.length > 0);
}
