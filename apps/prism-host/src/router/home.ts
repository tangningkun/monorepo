import type { ShellPage } from '../modules/registry';

export const homePage = {
    key: 'prism-host:home',
    path: '/',
    title: '首页',
    titleEn: 'Home',
    icon: 'home',
    pinned: true,
} as const satisfies ShellPage;

export const recentPagesKey = 'prism:recent-pages';
export const favoritePagesKey = 'prism:favorite-pages';
const recentLimit = 5;

/** 缓存缺失时从空列表开始，读取失败时保留原记录，跳过本次自动更新。 */
function loadRecentPages(): string[] | undefined {
    try {
        const keys: unknown = JSON.parse(sessionStorage.getItem(recentPagesKey) ?? '[]');
        if (!Array.isArray(keys) || !keys.every((key) => typeof key === 'string' && key.length > 0)) {
            throw new TypeError('Invalid recent page cache');
        }
        return [...new Set(keys)].slice(0, recentLimit);
    } catch (error) {
        console.warn('Unable to read recent pages', error);
        return undefined;
    }
}

/** 首页读取失败时暂时隐藏最近访问记录。 */
export function readRecentPages() {
    return loadRecentPages() ?? [];
}

/** 最近访问记录写入失败时仅告警，不打断页面切换。 */
export function recordPageVisit(key: string) {
    const recent = loadRecentPages();
    if (!recent) {
        return;
    }
    const next = [key, ...recent.filter((previous) => previous !== key)].slice(0, recentLimit);
    try {
        sessionStorage.setItem(recentPagesKey, JSON.stringify(next));
    } catch (error) {
        console.warn('Unable to save recent pages', error);
    }
}

/** 清除当前标签页的最近访问记录，不影响收藏。 */
export function clearRecentPages() {
    sessionStorage.removeItem(recentPagesKey);
}

/** 按收藏顺序返回去重后的页面键，缓存无法解析或格式错误时向调用方抛错。 */
export function readFavoritePages(): string[] {
    const keys: unknown = JSON.parse(sessionStorage.getItem(favoritePagesKey) ?? '[]');
    if (!Array.isArray(keys) || !keys.every((key) => typeof key === 'string' && key.length > 0)) {
        throw new TypeError('Invalid favorite page cache');
    }
    return [...new Set(keys)];
}

/** 按页面键首次出现的顺序去重，覆盖当前标签页的收藏列表。 */
export function saveFavoritePages(keys: readonly string[]) {
    sessionStorage.setItem(favoritePagesKey, JSON.stringify([...new Set(keys)]));
}
