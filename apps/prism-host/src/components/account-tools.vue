<script setup lang="ts">
import { computed, ref } from 'vue';
import { usePermission } from '@prism/auth';
import { useI18n, SysUiConfirmDialog, SysUiDialog, SysUiIcon, SysUiPopover, SysUiUserAvatar } from '@prism/ui';
import NotificationCenter from './notification-center.vue';
import ScreenLock from './screen-lock.vue';

const { t } = useI18n();
const props = defineProps<{ timeZone: string; locked: boolean }>();
const emit = defineEmits<{ 'update:locked': [locked: boolean]; logout: []; settings: [] }>();
const isProfileOpen = ref(false);
const isLockDialogOpen = ref(false);
const isLogoutDialogOpen = ref(false);
const lockLabel = computed(() => t('lock.action'));
const logoutLabel = computed(() => t('account.logout'));
const profileLabel = computed(() => t('account.profile'));
const closeLabel = computed(() => t('ui.closeDialog'));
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

function handleAccountAction(action: () => void, closeMenu: () => void) {
    closeMenu();
    action();
}

function openLockDialog() {
    if (!props.locked) {
        isLockDialogOpen.value = true;
    }
}

function handleLockChange(isLocked: boolean) {
    isLockDialogOpen.value = false;
    emit('update:locked', isLocked);
}

function openLogoutDialog() {
    isLockDialogOpen.value = false;
    isLogoutDialogOpen.value = true;
}

/** 所有退出入口共用确认流程，宿主完成会话清理后才移除锁屏遮罩。 */
function handleLogoutConfirm() {
    emit('logout');
}

defineExpose({ openLock: openLockDialog, openLogout: openLogoutDialog });
</script>

<template>
    <div class="account-tools">
        <notification-center :time-zone="resolvedTimeZone" />
        <button
            type="button"
            class="m-icon-button desktop-action"
            :title="lockLabel"
            :aria-label="lockLabel"
            @click="openLockDialog"
        >
            <sys-ui-icon name="lock" />
        </button>
        <button
            type="button"
            class="m-icon-button desktop-action"
            :title="logoutLabel"
            :aria-label="logoutLabel"
            @click="openLogoutDialog"
        >
            <sys-ui-icon name="logout" />
        </button>
        <sys-ui-popover class="account-menu" :label="t('account.menu')">
            <template #trigger>
                <sys-ui-user-avatar />
                <span class="online-dot" aria-hidden="true"></span>
            </template>
            <template #default="{ close }">
                <div class="identity">
                    <strong>{{ snapshot?.user.displayName }}</strong>
                    <span>{{ roleLabel }}</span>
                </div>
                <button
                    v-for="item in accountMenuItems"
                    :key="item.icon"
                    type="button"
                    class="menu-item"
                    :class="{ danger: item.icon === 'logout' }"
                    @click="handleAccountAction(item.action, close)"
                >
                    <sys-ui-icon :name="item.icon" />{{ item.label }}
                </button>
            </template>
        </sys-ui-popover>
        <sys-ui-dialog v-model:open="isProfileOpen" :title="profileLabel" :close-label="closeLabel" :width="380">
            <div class="profile">
                <sys-ui-user-avatar />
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
        </sys-ui-dialog>
        <screen-lock
            v-if="isLockDialogOpen || locked"
            :time-zone="resolvedTimeZone"
            :locked="locked"
            @cancel="isLockDialogOpen = false"
            @update:locked="handleLockChange"
            @logout="openLogoutDialog"
        />
        <sys-ui-confirm-dialog
            v-model:open="isLogoutDialogOpen"
            :title="logoutLabel"
            :message="t('account.confirmLogout')"
            :confirm-text="logoutLabel"
            :cancel-text="t('ui.cancel')"
            :close-label="closeLabel"
            @confirm="handleLogoutConfirm"
        />
    </div>
</template>

<style scoped lang="scss">
.account-tools {
    display: flex;
    align-items: center;
    flex: none;
    gap: inherit;
    white-space: normal;
}

.account-menu :deep(.m-icon-button) {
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

.account-menu :deep(.m-popover-panel) {
    width: min(218px, calc(100vw - 32px));
    max-height: calc(100dvh - 80px);
    overflow: auto;
    padding: 6px;
}

.identity {
    display: grid;
    gap: 2px;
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
    display: grid;
    justify-items: center;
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
    .desktop-action {
        display: none;
    }
}
</style>
