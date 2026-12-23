<script setup lang="ts">
import { Button as AButton, Popover as APopover, Empty as AEmpty } from 'ant-design-vue';
import { computed } from 'vue';
import { storeToRefs } from '@prism/stores';
import { useI18n, useLocalizedTitle, PrismIcon } from '@prism/ui';
import { useMenuPopover } from '@/composables/use-menu-popover';
import { useNotificationStore } from '@/stores/notifications';

const { isMenuOpen, menuTriggerRef, getMenuContainer, handleMenuBlur, handleMenuEscape } = useMenuPopover();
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
    <div class="notification-center relative" @focusout="handleMenuBlur" @keydown.esc="handleMenuEscape">
        <a-popover
            v-model:open="isMenuOpen"
            trigger="click"
            placement="bottomRight"
            destroy-tooltip-on-hide
            :get-popup-container="getMenuContainer"
            :overlay-inner-style="{ padding: 0 }"
        >
            <a-button
                ref="menuTriggerRef"
                type="text"
                class="m-icon-button"
                :title="notificationLabel"
                :aria-label="notificationLabel"
                :aria-expanded="isMenuOpen"
            >
                <prism-icon name="bell" />
                <span v-if="unreadCount" aria-hidden="true" class="bell-dot"></span>
            </a-button>
            <template #content>
                <div class="notification-center-panel">
                    <div class="notice-heading flex flex-wrap items-center gap-2.5">
                        <strong>{{ t('notifications.title') }}</strong>
                        <a-button type="text" :disabled="!unreadCount" @click="markNotificationsRead()">
                            {{ t('notifications.markAll') }}
                        </a-button>
                        <a-button type="text" :disabled="!notifications.length" @click="removeNotifications()">
                            {{ t('notifications.clear') }}
                        </a-button>
                    </div>
                    <ul v-if="notifications.length" class="notice-list">
                        <li
                            v-for="item in notifications"
                            :key="item.id"
                            class="flex items-center"
                            :class="{ unread: !item.read }"
                        >
                            <div class="notice-content min-w-0 flex-1">
                                <span>{{ getLocalizedTitle(item) }}</span>
                                <time :datetime="new Date(item.createdAt).toISOString()" :title="timeZone">{{
                                    notificationTimeFormatter.format(item.createdAt)
                                }}</time>
                            </div>
                            <a-button
                                v-if="!item.read"
                                type="text"
                                class="m-icon-button"
                                :title="t('notifications.mark')"
                                :aria-label="t('notifications.mark')"
                                @click="markNotificationsRead(item.id)"
                            >
                                <prism-icon name="check" />
                            </a-button>
                            <a-button
                                type="text"
                                class="m-icon-button remove"
                                :title="t('notifications.remove')"
                                :aria-label="t('notifications.remove')"
                                @click="removeNotifications(item.id)"
                            >
                                <prism-icon name="trash" />
                            </a-button>
                        </li>
                    </ul>
                    <a-empty
                        v-else
                        :image-style="{ height: 'auto' }"
                        class="py-4"
                        :description="t('notifications.empty')"
                    >
                        <template #image><prism-icon name="bell" size="xl" /></template>
                    </a-empty></div
            ></template>
        </a-popover>
    </div>
</template>

<style scoped lang="scss">
.notification-center-panel {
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

.notice-heading {
    padding: 12px 16px;
    border-bottom: 1px solid var(--m-line);
}

.notice-heading strong {
    margin-right: auto;
    font-size: var(--m-font-lg);
}

.notice-heading .ant-btn {
    height: auto;
    padding: 0;
    color: var(--m-primary);
    font-size: var(--m-font-sm);
}

.notice-heading .ant-btn:hover:not(:disabled) {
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

.ant-btn.remove:hover:not(:disabled) {
    color: var(--m-negative);
}

@media (width <= 480px) {
    .notification-center-panel {
        width: calc(100vw - 24px);
    }
}
</style>
