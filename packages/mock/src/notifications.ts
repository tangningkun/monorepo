export interface MockNotification {
    id: number;
    title: string;
    titleEn: string;
    createdAt: number;
    read: boolean;
}

const key = 'prism:notifications';

/** 首次加载时固定通知时间；空数组表示用户已清空，不能重新填充示例数据。 */
export function loadNotifications(): MockNotification[] {
    try {
        const stored = JSON.parse(sessionStorage.getItem(key) ?? 'null');
        if (
            Array.isArray(stored) &&
            stored.every(
                (item) =>
                    Number.isSafeInteger(item?.id) &&
                    typeof item.title === 'string' &&
                    typeof item.titleEn === 'string' &&
                    Number.isSafeInteger(item.createdAt) &&
                    Number.isFinite(new Date(item.createdAt).getTime()) &&
                    typeof item.read === 'boolean',
            )
        ) {
            return stored;
        }
    } catch {
        // 缓存损坏时重新生成示例通知。
    }
    const now = Date.now();
    const items = [
        {
            id: 1,
            title: '你有一项新的设计评审任务',
            titleEn: 'You have a new design review task',
            createdAt: now - 5 * 60_000,
            read: false,
        },
        {
            id: 2,
            title: '本周运营报告已生成',
            titleEn: 'Your weekly operations report is ready',
            createdAt: now - 2 * 3_600_000,
            read: false,
        },
        {
            id: 3,
            title: '工作台布局已更新',
            titleEn: 'The workspace layout has been updated',
            createdAt: now - 86_400_000,
            read: true,
        },
    ];
    saveNotifications(items);
    return items;
}

/** 写入当前标签页的通知快照；存储不可写时仍保留页面内操作。 */
export function saveNotifications(items: readonly MockNotification[]) {
    try {
        sessionStorage.setItem(key, JSON.stringify(items));
    } catch {
        // 存储不可写时仍允许在当前页面处理通知。
    }
}

/** 仅退出登录时重置会话；通知面板的清空操作应保存空数组。 */
export function clearNotifications() {
    sessionStorage.removeItem(key);
}
