<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from '@prism/stores';
import { useI18n, useLocalizedTitle, SysUiEmpty, SysUiIcon, SysUiPopover } from '@prism/ui';
import { useNotificationStore } from '@/stores/notifications';

const { t, locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const props = defineProps<{ timeZone: string }>();
const notificationStore = useNotificationStore();
const { notifications, unreadCount } = storeToRefs(notificationStore);
const { markNotificationsRead, removeNotifications } = notificationStore;
notificationStore.load();
const notificationLabel = computed(() =>
    unreadCount.value ? t('notifications.unread', { count: unreadCount.value }) : t('notifications.title'),
);
const notificationTimeFormatter = computed(
    () =>
        new Intl.DateTimeFormat(locale.value, {
            timeZone: props.timeZone,
            dateStyle: 'medium',
            timeStyle: 'short',
        }),
);
</script>

<template>
    <sys-ui-popover class="notification-center" :label="notificationLabel">
        <template #trigger>
            <sys-ui-icon name="bell" />
            <span v-if="unreadCount" aria-hidden="true" class="bell-dot"></span>
        </template>
        <div class="notice-heading">
            <strong>{{ t('notifications.title') }}</strong>
            <button type="button" :disabled="!unreadCount" @click="markNotificationsRead()">
                {{ t('notifications.markAll') }}
            </button>
            <button type="button" :disabled="!notifications.length" @click="removeNotifications()">
                {{ t('notifications.clear') }}
            </button>
        </div>
        <ul v-if="notifications.length" class="notice-list">
            <li v-for="item in notifications" :key="item.id" :class="{ unread: !item.read }">
                <div class="notice-content">
                    <span>{{ getLocalizedTitle(item) }}</span>
                    <time :datetime="new Date(item.createdAt).toISOString()" :title="timeZone">{{
                        notificationTimeFormatter.format(item.createdAt)
                    }}</time>
                </div>
                <button
                    v-if="!item.read"
                    type="button"
                    class="m-icon-button"
                    :title="t('notifications.mark')"
                    :aria-label="t('notifications.mark')"
                    @click="markNotificationsRead(item.id)"
                >
                    <sys-ui-icon name="check" />
                </button>
                <button
                    type="button"
                    class="m-icon-button remove"
                    :title="t('notifications.remove')"
                    :aria-label="t('notifications.remove')"
                    @click="removeNotifications(item.id)"
                >
                    <sys-ui-icon name="trash" />
                </button>
            </li>
        </ul>
        <sys-ui-empty v-else compact :description="t('notifications.empty')">
            <template #image><sys-ui-icon name="bell" size="xl" /></template>
        </sys-ui-empty>
    </sys-ui-popover>
</template>

<style scoped lang="scss">
.notification-center :deep(.m-popover-panel) {
    width: 368px;
    padding: 0;
    max-height: calc(100dvh - 80px);
    overflow: auto;
    overscroll-behavior: contain;
}

.bell-dot {
    position: absolute;
    top: 6px;
    right: 7px;
    width: 9px;
    height: 9px;
    background: var(--m-negative);
    border: 1.5px solid var(--m-surface);
    border-radius: 50%;
    pointer-events: none;
}

.notice-heading,
.notice-list li {
    display: flex;
    align-items: center;
}

.notice-heading {
    flex-wrap: wrap;
    gap: 10px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--m-line);
}

.notice-heading strong {
    margin-right: auto;
    font-size: var(--m-font-lg);
}

.notice-heading button {
    color: var(--m-primary);
    font-size: var(--m-font-sm);
}

.notice-heading button:hover:not(:disabled) {
    text-decoration: underline;
}

.notice-list {
    padding: 0 10px;
    margin: 0;
    list-style: none;
}

.notice-list li {
    padding: 12px 0;
    color: var(--m-secondary);
}

.notice-list li + li {
    border-top: 1px solid var(--m-line);
}

.notice-list li::before {
    content: '';
    flex: none;
    width: 6px;
    height: 6px;
    margin: 0 9px 0 5px;
    border-radius: 50%;
}

.notice-list .unread::before {
    background: var(--m-primary);
}

.notice-content {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
    white-space: normal;
}

.unread .notice-content span {
    color: var(--m-text);
    font-weight: var(--m-weight-medium);
}

.notice-content time {
    display: block;
    margin-top: 4px;
    color: var(--m-muted);
    font-size: var(--m-font-xs);
}

.remove:hover {
    color: var(--m-negative);
}

@media (width <= 480px) {
    .notification-center :deep(.m-popover-panel) {
        width: calc(100vw - 24px);
    }
}
</style>
