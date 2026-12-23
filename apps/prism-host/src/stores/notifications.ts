import { defineStore } from '@prism/stores';
import { computed, inject, onScopeDispose, ref, type InjectionKey } from 'vue';

interface NotificationItem {
    id: number;
    title: string;
    titleEn: string;
    createdAt: number;
    read: boolean;
}

interface NotificationSource {
    /** 读取当前用户的通知快照，空数组表示已清空。 */
    load(): NotificationItem[];
    /** 保存已读或删除后的完整快照，包含用户主动清空的情况。 */
    save(items: readonly NotificationItem[]): void;
}

export const notificationSourceKey: InjectionKey<NotificationSource> = Symbol('notification-source');

const NOTIFICATION_DURATION_MS = 3_500;

export const useNotificationStore = defineStore(
    'host.notifications',
    () => {
        const source = inject(notificationSourceKey, null);
        if (!source) {
            throw new Error('请在宿主入口提供通知数据源');
        }
        const { load: loadNotifications, save: saveNotifications } = source;
        const notification = ref('');
        const notifications = ref<NotificationItem[]>([]);
        const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length);
        let notificationTimer: ReturnType<typeof setTimeout> | undefined;
        let hasLoaded = false;

        /** 用最新消息替换临时提示并重新计时，传空串时立即关闭。 */
        function notify(message: string) {
            notification.value = message;
            clearTimeout(notificationTimer);
            notificationTimer = message
                ? setTimeout(() => {
                      notification.value = '';
                  }, NOTIFICATION_DURATION_MS)
                : undefined;
        }

        /** 同一账号首次打开通知中心时读取一次快照，已清空时不重新填充。 */
        function load() {
            if (!hasLoaded) {
                notifications.value = loadNotifications();
                hasLoaded = true;
            }
        }

        /** 标记指定通知已读；不传编号时标记当前列表的全部通知。 */
        function markNotificationsRead(id?: number) {
            notifications.value = notifications.value.map((item) =>
                id === undefined || item.id === id ? { ...item, read: true } : item,
            );
            saveNotifications(notifications.value);
        }

        /** 删除指定通知；不传编号时持久化空列表。 */
        function removeNotifications(id?: number) {
            notifications.value = id === undefined ? [] : notifications.value.filter((item) => item.id !== id);
            saveNotifications(notifications.value);
        }

        /** 切换账号时清除提示和内存快照，下次打开通知中心时重新读取。 */
        function $reset() {
            notify('');
            hasLoaded = false;
            notifications.value = [];
        }

        onScopeDispose(() => clearTimeout(notificationTimer));
        return {
            notification,
            notifications,
            unreadCount,
            notify,
            load,
            markNotificationsRead,
            removeNotifications,
            $reset,
        };
    },
    { resetOnAccountChange: true },
);
