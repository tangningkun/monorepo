<script setup lang="ts">
import { Button as AButton, Popover as APopover, Modal as AModal } from 'ant-design-vue';
import { computed, ref } from 'vue';
import { usePermission } from '@prism/auth';
import { useI18n, PrismIcon, PrismUserAvatar } from '@prism/ui';
import { useMenuPopover } from '@/composables/use-menu-popover';
import NotificationCenter from './notification-center.vue';
import ScreenLock from './screen-lock.vue';

const { isMenuOpen, menuTriggerRef, getMenuContainer, handleMenuBlur, handleMenuEscape, handleMenuAction } =
    useMenuPopover();
const { t } = useI18n();
const props = defineProps<{ timeZone: string; locked: boolean }>();
const emit = defineEmits<{ 'update:locked': [locked: boolean]; logout: []; settings: [] }>();
const isProfileOpen = ref(false);
const isLockDialogOpen = ref(false);
const isLogoutDialogOpen = ref(false);
const lockLabel = computed(() => t('lock.action'));
const logoutLabel = computed(() => t('account.logout'));
const profileLabel = computed(() => t('account.profile'));
const { snapshot } = usePermission();
const roleLabel = computed(() =>
    snapshot.value?.roles.map((role) => (role === 'admin' ? t('account.admin') : role)).join(', '),
);
const resolvedTimeZone = computed(() => {
    try {
        return new Intl.DateTimeFormat('en', { timeZone: props.timeZone }).resolvedOptions().timeZone;
    } catch {
        return 'UTC';
    }
});
const accountMenuItems = computed(
    () =>
        [
            {
                icon: 'user',
                label: profileLabel.value,
                action: () => {
                    isProfileOpen.value = true;
                },
            },
            { icon: 'settings', label: t('account.settings'), action: () => emit('settings') },
            { icon: 'lock', label: lockLabel.value, action: openLockDialog },
            { icon: 'logout', label: logoutLabel.value, action: openLogoutDialog },
        ] as const,
);

/** 仅在未锁屏时打开锁屏设置，避免快捷键重复拉起对话框。 */
function openLockDialog() {
    if (!props.locked) {
        isLockDialogOpen.value = true;
    }
}

/** 关闭锁屏设置，并将新的锁定状态同步给宿主。 */
function handleLockChange(isLocked: boolean) {
    isLockDialogOpen.value = false;
    emit('update:locked', isLocked);
}

/** 收起锁屏设置并打开退出确认框，不改变当前锁定状态。 */
function openLogoutDialog() {
    isLockDialogOpen.value = false;
    isLogoutDialogOpen.value = true;
}

/** 所有退出入口共用确认流程，宿主完成会话清理后才移除锁屏遮罩。 */
function handleLogoutConfirm() {
    isLogoutDialogOpen.value = false;
    emit('logout');
}

defineExpose({ openLock: openLockDialog, openLogout: openLogoutDialog });
</script>

<template>
    <div class="account-tools flex flex-none items-center">
        <notification-center :time-zone="resolvedTimeZone" />
        <a-button
            type="text"
            class="m-icon-button desktop-action"
            :title="lockLabel"
            :aria-label="lockLabel"
            @click="openLockDialog"
        >
            <prism-icon name="lock" />
        </a-button>
        <a-button
            type="text"
            class="m-icon-button desktop-action"
            :title="logoutLabel"
            :aria-label="logoutLabel"
            @click="openLogoutDialog"
        >
            <prism-icon name="logout" />
        </a-button>
        <div class="account-menu relative" @focusout="handleMenuBlur" @keydown.esc="handleMenuEscape">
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
                    :title="t('account.menu')"
                    :aria-label="t('account.menu')"
                    :aria-expanded="isMenuOpen"
                >
                    <prism-user-avatar />
                    <span class="online-dot" aria-hidden="true"></span>
                </a-button>
                <template #content>
                    <div class="account-menu-panel">
                        <div class="identity grid gap-0.5">
                            <strong>{{ snapshot?.user.displayName }}</strong>
                            <span>{{ roleLabel }}</span>
                        </div>
                        <a-button
                            v-for="item in accountMenuItems"
                            :key="item.icon"
                            type="text"
                            class="menu-item"
                            :class="{ danger: item.icon === 'logout' }"
                            @click="handleMenuAction(item.action)"
                        >
                            <prism-icon :name="item.icon" />{{ item.label }}
                        </a-button>
                    </div>
                </template>
            </a-popover>
        </div>
        <a-modal
            v-model:open="isProfileOpen"
            centered
            destroy-on-close
            :footer="null"
            :title="profileLabel"
            :width="380"
        >
            <div class="profile grid justify-items-center">
                <prism-user-avatar />
                <dl>
                    <dt>{{ t('account.name') }}</dt>
                    <dd>{{ snapshot?.user.displayName }}</dd>
                    <dt>{{ t('account.username') }}</dt>
                    <dd>{{ snapshot?.user.id }}</dd>
                    <dt>{{ t('account.role') }}</dt>
                    <dd>{{ roleLabel }}</dd>
                    <dt>{{ t('account.zone') }}</dt>
                    <dd>{{ resolvedTimeZone }}</dd>
                </dl>
            </div>
        </a-modal>
        <screen-lock
            v-if="isLockDialogOpen || locked"
            :time-zone="resolvedTimeZone"
            :locked="locked"
            @cancel="isLockDialogOpen = false"
            @update:locked="handleLockChange"
            @logout="openLogoutDialog"
        />
        <!-- 原生锁屏位于浏览器顶层，退出确认必须挂载在其内部。 -->
        <a-modal
            v-model:open="isLogoutDialogOpen"
            centered
            destroy-on-close
            :width="416"
            :get-container="locked ? 'dialog.privacy-mask[open]' : undefined"
            :title="logoutLabel"
        >
            {{ t('account.confirmLogout') }}
            <template #footer>
                <a-button autofocus @click="isLogoutDialogOpen = false">{{ t('ui.cancel') }}</a-button>
                <a-button type="primary" danger @click="handleLogoutConfirm">{{ logoutLabel }}</a-button>
            </template>
        </a-modal>
    </div>
</template>

<style scoped lang="scss">
.account-tools {
    gap: inherit;
    white-space: normal;
}

.account-menu .m-icon-button {
    position: relative;
    border-radius: 50%;
}

.online-dot {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    border: 2px solid var(--m-surface);
    background: var(--m-teal);
}

.account-menu-panel {
    width: min(218px, calc(100vw - 32px));
    max-height: calc(100dvh - 80px);
    overflow: auto;
    padding: 6px;
}

.identity {
    padding: 8px 12px 12px;
    border-bottom: 1px solid var(--m-line);
    margin-bottom: 4px;
}

.identity span,
.profile dt {
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}

.menu-item {
    height: auto;
    white-space: normal;
    text-align: start;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 9px 12px;
    border-radius: var(--m-radius-sm);
    color: var(--m-secondary);
}

.menu-item:hover {
    background: var(--m-hover);
    color: var(--m-primary);
}

.menu-item.danger {
    color: var(--m-negative);
}

.profile {
    gap: 18px;
}

.profile .m-avatar {
    width: 64px;
}

.profile dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 10px 20px;
    width: 100%;
    margin: 0;
}

.profile dd {
    margin: 0;
    text-align: right;
    overflow-wrap: anywhere;
}

@media (width <= 980px) {
    .m-icon-button.desktop-action {
        display: none;
    }
}
</style>
