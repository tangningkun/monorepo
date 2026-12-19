import type { ShellPage } from '../modules/registry';

export const tabsKey = 'prism:tabs';
export type Tab = ShellPage & { fullPath: string };
export type CloseScope = 'current' | 'left' | 'right' | 'others' | 'all';

/** 一个公开页面只对应一个标签；再次访问时保留排序、固定状态，更新查询串与锚点。 */
export function visit(tabs: Tab[], page: ShellPage, fullPath: string) {
    const existing = tabs.find((tab) => tab.key === page.key);
    if (existing) {
        existing.fullPath = fullPath;
    } else {
        tabs.push({ ...page, fullPath });
    }
}

/**
 * 按最新清单恢复标签，不信任缓存中的地址、标题和图标。
 * @param raw 当前浏览器标签页的会话快照，首次访问时为 null。
 * @param pages 当前已注册的在线页面。
 */
export function restoreTabs(raw: string | null, pages: readonly ShellPage[]): Tab[] {
    const tabs: Tab[] = [];
    let records: unknown;
    try {
        records = raw ? JSON.parse(raw) : null;
    } catch {
        records = null;
    }
    if (Array.isArray(records)) {
        for (const record of records) {
            let key = record?.key;
            let url = record?.fullPath;
            const moved = typeof key === 'string' && /^prism-workbench:(icons|controls)$/.exec(key);
            if (moved && typeof url === 'string' && url.split(/[?#]/, 1)[0] === `/workbench/${moved[1]}`) {
                key = `prism-library:${moved[1]}`;
                url = url.replace('/workbench/', '/library/');
            }
            const page = pages.find((item) => item.key === key);
            if (
                !page ||
                tabs.some((tab) => tab.key === page.key) ||
                typeof url !== 'string' ||
                /[\\\r\n\t]/.test(url) ||
                url.split(/[?#]/, 1)[0] !== page.path ||
                typeof record.pinned !== 'boolean'
            ) {
                continue;
            }
            tabs.push({ ...page, fullPath: url, pinned: record.pinned });
        }
    }
    return tabs.length ? tabs : pages.filter((page) => page.pinned).map((page) => ({ ...page, fullPath: page.path }));
}

/** 以菜单目标而不是当前路由为基准计算关闭范围，固定页永远不参与批量关闭。 */
export function closingTabs(tabs: readonly Tab[], target: Tab, scope: CloseScope) {
    const index = tabs.findIndex((tab) => tab.key === target.key);
    if (index < 0) {
        return [];
    }
    return tabs.filter((tab, i) => {
        if (tab.pinned) {
            return false;
        }
        switch (scope) {
            case 'current':
                return i === index;
            case 'left':
                return i < index;
            case 'right':
                return i > index;
            case 'others':
                return i !== index;
            case 'all':
                return true;
        }
    });
}

/** 若当前标签被关闭，优先切到右邻，再回退到左邻；没有剩余项时由调用方打开首页。 */
export function nextTab(tabs: readonly Tab[], removed: readonly Tab[], activeKey?: string) {
    const index = tabs.findIndex((tab) => tab.key === activeKey);
    if (index < 0 || !removed.includes(tabs[index])) {
        return;
    }
    return (
        tabs.slice(index + 1).find((tab) => !removed.includes(tab)) ??
        tabs
            .slice(0, index)
            .reverse()
            .find((tab) => !removed.includes(tab))
    );
}
