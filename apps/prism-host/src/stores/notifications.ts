import { loadNotifications, saveNotifications, type MockNotification } from '@prism/mock';
import { defineStore } from '@prism/stores';
import { computed, onScopeDispose, ref } from 'vue';

const NOTIFICATION_DURATION_MS = 3_500;

export const useNotificationStore = defineStore(
    'host.notifications',
    () => {
        const notification = ref('');
        const notifications = ref<MockNotification[]>([]);
        const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length);
        let notificationTimer: ReturnType<typeof setTimeout> | undefined;
        let hasLoaded = false;

        function notify(message: string) {
            notification.value = message;
            clearTimeout(notificationTimer);
            notificationTimer = message
                ? setTimeout(() => {
                      notification.value = '';
                  }, NOTIFICATION_DURATION_MS)
                : undefined;
        }

        function load() {
            if (!hasLoaded) {
                notifications.value = loadNotifications();
                hasLoaded = true;
            }
        }

        function markNotificationsRead(id?: number) {
            notifications.value = notifications.value.map((item) =>
                id === undefined || item.id === id ? { ...item, read: true } : item,
            );
            saveNotifications(notifications.value);
        }

        function removeNotifications(id?: number) {
            notifications.value = id === undefined ? [] : notifications.value.filter((item) => item.id !== id);
            saveNotifications(notifications.value);
        }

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
