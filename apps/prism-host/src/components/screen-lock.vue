<script setup lang="ts">
import { Button as AButton, Input as AInput, Modal as AModal } from 'ant-design-vue';
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { usePermission } from '@prism/auth';
import { useI18n, PrismIcon, PrismUserAvatar } from '@prism/ui';
import { createScreenLock, matchesScreenLock, screenLockKey } from '../session/screen-lock';

const CLOCK_INTERVAL_MS = 1_000;

const { t, locale } = useI18n();
const { snapshot } = usePermission();
const props = defineProps<{ timeZone: string; locked: boolean }>();
const emit = defineEmits<{ 'update:locked': [locked: boolean]; cancel: []; logout: [] }>();
// 弹窗底部按钮通过 form 属性关联表单，前缀避免与独立挂载的微应用 ID 冲突。
const lockFormId = `prism-screen-lock-${useId()}`;
const lockDialogRef = ref<HTMLDialogElement>();
const passwordInputRef = ref<{ focus(): void }>();
const password = ref('');
const isSubmitting = ref(false);
const errorMessages = computed(() => ({
    empty: t('lock.empty'),
    mismatch: t('lock.mismatch'),
    unsupported: t('lock.unsupported'),
    failed: t('lock.failed'),
}));
const errorKey = ref<keyof typeof errorMessages.value>();
const currentTime = ref(Date.now());
const timeFormatter = computed(
    () =>
        new Intl.DateTimeFormat(locale.value, {
            timeZone: props.timeZone,
            hourCycle: 'h23',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        }),
);
const dateFormatter = computed(
    () =>
        new Intl.DateTimeFormat(locale.value, {
            timeZone: props.timeZone,
            dateStyle: 'full',
        }),
);

// 设置弹窗与全屏遮罩互斥。等 DOM 切换完成再进入浏览器顶层，刷新恢复时也走同一流程。
watch(
    lockDialogRef,
    (dialog, _, onCleanup) => {
        if (!dialog) {
            return;
        }
        dialog.showModal();
        currentTime.value = Date.now();
        const clockTimer = window.setInterval(() => {
            currentTime.value = Date.now();
        }, CLOCK_INTERVAL_MS);
        onCleanup(() => {
            window.clearInterval(clockTimer);
            dialog.close();
        });
    },
    { flush: 'post' },
);

// Web Crypto 的派生任务无法中止；组件销毁后丢弃结果，避免退出后写回旧会话。
let isComponentActive = true;
onBeforeUnmount(() => {
    isComponentActive = false;
});

/** 原生 close 事件不能取消；锁定期间意外关闭时恢复，正常卸载时不重开。 */
function restoreLockDialog() {
    if (isComponentActive && props.locked && lockDialogRef.value?.isConnected && !lockDialogRef.value.open) {
        lockDialogRef.value.showModal();
    }
}

/** 先写入或移除会话记录，成功后再通知外层切换遮罩。 */
async function handleLockSubmit() {
    if (isSubmitting.value) {
        return;
    }
    if (!password.value.trim()) {
        errorKey.value = 'empty';
        passwordInputRef.value?.focus();
        return;
    }
    if (!globalThis.crypto?.subtle) {
        errorKey.value = 'unsupported';
        return;
    }
    isSubmitting.value = true;
    errorKey.value = undefined;
    const isUnlocking = props.locked;
    try {
        if (isUnlocking) {
            const record = sessionStorage.getItem(screenLockKey);
            const isPasswordValid = await matchesScreenLock(password.value, record);
            if (!isComponentActive || !props.locked) {
                return;
            }
            if (!isPasswordValid || record !== sessionStorage.getItem(screenLockKey)) {
                errorKey.value = 'mismatch';
                return;
            }
            sessionStorage.removeItem(screenLockKey);
        } else {
            const record = await createScreenLock(password.value);
            if (!isComponentActive || props.locked) {
                return;
            }
            sessionStorage.setItem(screenLockKey, record);
        }
        emit('update:locked', !isUnlocking);
    } catch {
        errorKey.value = 'failed';
    } finally {
        password.value = '';
        isSubmitting.value = false;
        if (errorKey.value) {
            await nextTick();
            passwordInputRef.value?.focus();
        }
    }
}
</script>

<template>
    <dialog
        v-if="locked"
        ref="lockDialogRef"
        class="privacy-mask"
        aria-modal="true"
        :aria-labelledby="lockFormId"
        closedby="none"
        @keydown.esc.stop.prevent
        @cancel.prevent
        @close="restoreLockDialog"
    >
        <div class="lock-content">
            <time :datetime="new Date(currentTime).toISOString()">{{ timeFormatter.format(currentTime) }}</time>
            <div class="lock-date">{{ dateFormatter.format(currentTime) }} · {{ timeZone }}</div>
            <form class="unlock-form grid gap-2.5" novalidate @submit.prevent="handleLockSubmit">
                <prism-user-avatar />
                <strong>{{ snapshot?.user.displayName }}</strong>
                <div :id="lockFormId" class="lock-title flex items-center justify-center gap-1.5">
                    <prism-icon name="lock" />{{ t('lock.locked') }}
                </div>
                <a-input
                    ref="passwordInputRef"
                    v-model:value="password"
                    type="password"
                    size="large"
                    autofocus
                    autocomplete="off"
                    :readonly="isSubmitting"
                    :placeholder="t('lock.prompt')"
                    :aria-label="t('lock.password')"
                    :status="errorKey ? 'error' : undefined"
                    :aria-invalid="!!errorKey"
                    @input="errorKey = undefined"
                />
                <div v-if="errorKey" class="lock-error" role="alert">{{ errorMessages[errorKey] }}</div>
                <a-button
                    html-type="submit"
                    type="primary"
                    size="large"
                    :loading="isSubmitting"
                    :disabled="isSubmitting"
                    >{{ t('lock.unlock') }}</a-button
                >
                <a-button type="text" :disabled="isSubmitting" @click="emit('logout')">
                    <prism-icon name="logout" />{{ t('account.logout') }}
                </a-button>
            </form>
        </div>
    </dialog>
    <a-modal
        v-else
        centered
        destroy-on-close
        open
        :title="t('lock.action')"
        :width="420"
        :closable="!isSubmitting"
        :mask-closable="!isSubmitting"
        :keyboard="!isSubmitting"
        @cancel="!isSubmitting && emit('cancel')"
    >
        <form :id="lockFormId" novalidate @submit.prevent="handleLockSubmit">
            <p class="lock-hint">
                {{ t('lock.hint') }}
            </p>
            <a-input
                ref="passwordInputRef"
                v-model:value="password"
                type="password"
                autofocus
                autocomplete="new-password"
                :readonly="isSubmitting"
                :placeholder="t('lock.set')"
                :aria-label="t('lock.password')"
                :status="errorKey ? 'error' : undefined"
                :aria-invalid="!!errorKey"
                @input="errorKey = undefined"
            >
                <template #prefix><prism-icon name="lock" /></template>
            </a-input>
            <div v-if="errorKey" class="lock-error" role="alert">{{ errorMessages[errorKey] }}</div>
        </form>
        <template #footer>
            <a-button :disabled="isSubmitting" @click="emit('cancel')">{{ t('ui.cancel') }}</a-button>
            <a-button
                :form="lockFormId"
                html-type="submit"
                type="primary"
                :loading="isSubmitting"
                :disabled="isSubmitting"
                >{{ t('lock.action') }}</a-button
            >
        </template>
    </a-modal>
</template>

<style scoped lang="scss">
.lock-hint {
    margin: 0 0 16px;
    color: var(--m-secondary);
}

.lock-error {
    margin-top: 8px;
    color: var(--m-negative);
    font-size: var(--m-font-sm);
}

.privacy-mask {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 24px 16px;
    border: 0;
    overflow: auto;
    overscroll-behavior: contain;
    color: var(--m-text);
    background:
        radial-gradient(ellipse at 20% 10%, var(--m-soft), transparent 68%),
        radial-gradient(ellipse at 80% 90%, color-mix(in srgb, var(--m-teal) 9%, transparent), transparent 65%),
        var(--m-bg);

    &[open] {
        display: flex;
    }

    &::backdrop {
        background: var(--m-bg);
    }
}

.lock-content {
    width: min(100%, 380px);
    margin: auto;
    text-align: center;
}

.lock-content time {
    font-size: clamp(40px, 12vw, 68px);
    font-weight: var(--m-weight-medium);
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
}

.lock-date {
    color: var(--m-secondary);
    margin: 6px 0 24px;
    overflow-wrap: anywhere;
}

.unlock-form {
    padding: clamp(20px, 5vw, 32px);
    background: var(--m-surface);
    border-radius: var(--m-radius);
    border: 1px solid var(--m-line);
    box-shadow: var(--m-popup-shadow);
}

.unlock-form .m-avatar {
    justify-self: center;
    width: 60px;
}

.unlock-form strong {
    font-size: var(--m-font-xl);
}

.lock-title {
    color: var(--m-secondary);
    margin-bottom: 8px;
}
</style>
