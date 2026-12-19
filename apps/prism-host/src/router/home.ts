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

export function readRecentPages() {
    try {
        const keys: unknown = JSON.parse(sessionStorage.getItem(recentPagesKey) ?? '[]');
        return Array.isArray(keys)
            ? [...new Set(keys.filter((key): key is string => typeof key === 'string'))].slice(0, recentLimit)
            : [];
    } catch {
        return [];
    }
}

export function recordPageVisit(key: string) {
    const recent = readRecentPages().filter((previous) => previous !== key);
    sessionStorage.setItem(recentPagesKey, JSON.stringify([key, ...recent].slice(0, recentLimit)));
}

export function clearRecentPages() {
    sessionStorage.removeItem(recentPagesKey);
}

export function readFavoritePages(): string[] {
    const keys: unknown = JSON.parse(sessionStorage.getItem(favoritePagesKey) ?? '[]');
    if (!Array.isArray(keys) || !keys.every((key) => typeof key === 'string' && key.length > 0)) {
        throw new TypeError('Invalid favorite page cache');
    }
    return [...new Set(keys)];
}

export function saveFavoritePages(keys: readonly string[]) {
    sessionStorage.setItem(favoritePagesKey, JSON.stringify([...new Set(keys)]));
}
