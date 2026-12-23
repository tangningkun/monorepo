<script setup lang="ts">
import { Button as AButton, Checkbox as ACheckbox, Input as AInput, Modal as AModal } from 'ant-design-vue';
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { isRequestFailure } from '@prism/request';
import { PrismBrandMark, PrismIcon, PrismThemeControls, useI18n } from '@prism/ui';
import { routeSources } from '@/modules';
import { returnPath } from '@/router/auth';
import { demoAccount, expired, session } from '@/session';
import LoginArtwork from './login-artwork.vue';

const USERNAME_KEY = 'prism:login-username';
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const username = ref(localStorage.getItem(USERNAME_KEY) ?? '');
const password = ref('');
const shouldRemember = ref(!!username.value);
const usernameRef = ref<{ focus(): void }>();
const passwordRef = ref<{ focus(): void }>();
const submitRef = ref<InstanceType<typeof AButton>>();
const activeField = ref<'username' | 'password'>();
const isPasswordVisible = ref(false);
const isCapsLockOn = ref(false);
const isHelpOpen = ref(false);
const isDemoFilled = ref(false);
const isValidated = ref(false);
const isUsernameMissing = computed(() => isValidated.value && !username.value.trim());
const isPasswordMissing = computed(() => isValidated.value && !password.value);
const loginErrorKey = ref('');
const status = ref<'idle' | 'submitting' | 'success'>('idle');
const { phase, signingOut, logoutFailed } = session;
const isBusy = computed(() => status.value !== 'idle' || signingOut.value);
const controller = new AbortController();
let successTimer: number | undefined;
onBeforeUnmount(() => {
    controller.abort();
    window.clearTimeout(successTimer);
});

/** 会话建立后回到合法深链；会话失效时清空密码并允许重新提交。 */
function enterWorkspace() {
    if (!session.snapshot.value) {
        status.value = 'idle';
        password.value = '';
        isDemoFilled.value = false;
    } else if (!controller.signal.aborted) {
        void router.replace(returnPath(route.query.redirect, routeSources));
    }
}

/** 恢复请求失败后手动重试，按最新会话状态决定是否进入工作区。 */
async function retryRestore() {
    await session.retry();
    enterWorkspace();
}

/** 用户修改输入时清除旧错误和演示填入标识。 */
function handleEdit() {
    loginErrorKey.value = '';
    isDemoFilled.value = false;
}

/** 取消记住用户名时立即清除已保存的偏好。 */
function handleRememberChange(remember: boolean) {
    if (!remember) {
        localStorage.removeItem(USERNAME_KEY);
    }
}

/** 根据密码框键盘事件更新大写锁定提示。 */
function handlePasswordKey(event: KeyboardEvent) {
    isCapsLockOn.value = event.getModifierState('CapsLock');
}

/** 失焦时重置当前输入栏和大写锁定提示。 */
function handlePasswordBlur() {
    activeField.value = undefined;
    isCapsLockOn.value = false;
}

let focusSubmitAfterHelp = false;
/** 从帮助弹窗填入演示账号后，等关闭动画结束再聚焦登录按钮。 */
function handleHelpClosed() {
    if (focusSubmitAfterHelp) {
        focusSubmitAfterHelp = false;
        submitRef.value?.$el.focus();
    }
}

/** 仅填入演示环境提供的账号，不自动提交；帮助弹窗打开时等关闭后再移动焦点。 */
async function fillDemoCredentials() {
    if (!demoAccount || isBusy.value) {
        return;
    }
    focusSubmitAfterHelp = isHelpOpen.value;
    isHelpOpen.value = false;
    isPasswordVisible.value = false;
    username.value = demoAccount.username;
    password.value = demoAccount.password;
    loginErrorKey.value = '';
    isDemoFilled.value = true;
    if (!focusSubmitAfterHelp) {
        await nextTick();
        submitRef.value?.$el.focus();
    }
}

/** 验证必填项并防止重复登录；离开页面时取消请求，失败后恢复输入焦点。 */
async function handleLoginSubmit() {
    if (isBusy.value) {
        return;
    }
    isValidated.value = true;
    loginErrorKey.value = '';
    if (isUsernameMissing.value || isPasswordMissing.value) {
        (isUsernameMissing.value ? usernameRef : passwordRef).value?.focus();
        return;
    }

    isPasswordVisible.value = false;
    status.value = 'submitting';
    try {
        await session.signIn({ username: username.value.trim(), password: password.value }, controller.signal);
        if (shouldRemember.value) {
            // 偏好存储空间不足时，已建立的会话仍可正常进入工作区。
            try {
                localStorage.setItem(USERNAME_KEY, username.value.trim());
            } catch {
                shouldRemember.value = false;
            }
        }
        status.value = 'success';
        successTimer = window.setTimeout(enterWorkspace, 450);
    } catch (failure) {
        status.value = 'idle';
        const kind = isRequestFailure(failure) ? failure.kind : undefined;
        if (controller.signal.aborted || kind === 'aborted') {
            return;
        }
        loginErrorKey.value =
            kind === 'unauthorized' ? 'login.invalid' : kind === 'forbidden' ? 'login.forbidden' : 'login.signInFailed';
        await nextTick();
        passwordRef.value?.focus();
    }
}
</script>

<template>
    <main class="login-page">
        <header class="login-bar flex items-center justify-between">
            <prism-brand-mark />
            <prism-theme-controls />
        </header>

        <section class="login-hero flex min-w-0 flex-col items-center justify-center">
            <LoginArtwork
                :is-curious="activeField === 'username'"
                :username-length="username.length"
                :is-private="activeField === 'password' || (isPasswordVisible && !!password)"
                :has-error="!!loginErrorKey || isUsernameMissing || isPasswordMissing"
                :is-happy="isDemoFilled || status === 'success'"
                :is-busy="status === 'submitting'"
            />
            <div class="login-caption">
                <h2>{{ t('login.hero') }}</h2>
                <p>{{ t('login.description') }}</p>
            </div>
        </section>

        <section class="login-content flex min-w-0 flex-col items-center justify-center">
            <div
                v-if="phase === 'failed' || phase === 'restoring' || phase === 'unconfigured'"
                class="login-form"
                role="status"
            >
                <h1>{{ t('common.login') }}</h1>
                <p class="login-intro">{{ t('login.' + phase) }}</p>
                <a-button v-if="phase === 'failed'" type="primary" class="m-button login-submit" @click="retryRestore">
                    {{ t('module.retry') }}
                </a-button>
            </div>
            <form v-else class="login-form" novalidate :aria-busy="isBusy" @submit.prevent="handleLoginSubmit">
                <h1>{{ t('login.welcome') }}</h1>
                <p class="login-intro" role="status">
                    {{ t(logoutFailed ? 'login.logoutFailed' : expired ? 'login.expired' : 'login.subtitle') }}
                </p>

                <label for="username">{{ t('login.username') }}</label>
                <a-input
                    id="username"
                    ref="usernameRef"
                    v-model:value="username"
                    name="username"
                    autocomplete="username"
                    autocapitalize="none"
                    spellcheck="false"
                    :placeholder="t('login.userHint')"
                    :status="isUsernameMissing ? 'error' : undefined"
                    :aria-invalid="isUsernameMissing"
                    :aria-describedby="isUsernameMissing ? 'username-error' : undefined"
                    :disabled="isBusy"
                    allow-clear
                    required
                    @change="handleEdit"
                    @focus="activeField = 'username'"
                    @blur="activeField = undefined"
                >
                    <template #prefix><prism-icon class="field-icon" name="user" size="lg" /></template>
                </a-input>
                <div v-if="isUsernameMissing" id="username-error" role="alert" class="login-error">
                    <prism-icon name="error" size="sm" />{{ t('login.userHint') }}
                </div>

                <div class="password-label">
                    <label for="password">{{ t('login.password') }}</label>
                    <span v-if="isCapsLockOn" role="status">{{ t('login.capsLock') }}</span>
                </div>
                <a-input
                    id="password"
                    ref="passwordRef"
                    v-model:value="password"
                    name="password"
                    :type="isPasswordVisible ? 'text' : 'password'"
                    autocomplete="current-password"
                    autocapitalize="none"
                    spellcheck="false"
                    :placeholder="t('login.passwordHint')"
                    :status="isPasswordMissing || loginErrorKey ? 'error' : undefined"
                    :aria-invalid="isPasswordMissing || !!loginErrorKey"
                    :aria-describedby="isPasswordMissing || loginErrorKey ? 'password-error' : undefined"
                    :disabled="isBusy"
                    required
                    @change="handleEdit"
                    @focus="activeField = 'password'"
                    @blur="handlePasswordBlur"
                    @keydown="handlePasswordKey"
                    @keyup="handlePasswordKey"
                >
                    <template #prefix><prism-icon class="field-icon" name="lock" size="lg" /></template>
                    <template #suffix>
                        <a-button
                            type="text"
                            class="m-icon-button"
                            :disabled="isBusy"
                            :aria-label="isPasswordVisible ? t('login.hide') : t('login.show')"
                            @mousedown.prevent
                            @click="isPasswordVisible = !isPasswordVisible"
                        >
                            <prism-icon :name="isPasswordVisible ? 'hidden' : 'eye'" size="lg" />
                        </a-button>
                    </template>
                </a-input>
                <div v-if="isPasswordMissing || loginErrorKey" id="password-error" role="alert" class="login-error">
                    <prism-icon name="error" size="sm" />{{ t(loginErrorKey || 'login.passwordHint') }}
                </div>

                <div class="login-options">
                    <a-checkbox
                        v-model:checked="shouldRemember"
                        :disabled="isBusy"
                        @change="handleRememberChange($event.target.checked)"
                    >
                        {{ t('login.remember') }}
                    </a-checkbox>
                    <a-button v-if="demoAccount" type="text" :disabled="isBusy" @click="isHelpOpen = true">
                        {{ t('login.help') }}
                    </a-button>
                </div>

                <a-button
                    ref="submitRef"
                    type="primary"
                    html-type="submit"
                    class="m-button login-submit"
                    :loading="status === 'submitting'"
                    :disabled="isBusy"
                    aria-live="polite"
                >
                    <prism-icon v-if="status === 'success'" name="check" size="lg" />
                    {{ t(signingOut ? 'login.signingOut' : isBusy ? 'login.' + status : 'common.login') }}
                    <prism-icon v-if="!isBusy" name="arrow" size="lg" />
                </a-button>

                <div v-if="demoAccount" class="login-demo flex min-w-0 items-center gap-3">
                    <span class="demo-icon"><prism-icon name="mdi:rocket-launch-outline" size="xl" /></span>
                    <div>
                        <strong>{{ t('login.demo') }}</strong>
                        <div class="demo-credentials">
                            {{ demoAccount.username }} <span>/</span> {{ demoAccount.password }}
                        </div>
                    </div>
                    <a-button type="text" :disabled="isBusy" aria-live="polite" @click="fillDemoCredentials">
                        <prism-icon v-if="isDemoFilled" name="check" size="sm" />
                        {{ t(isDemoFilled ? 'login.filled' : 'login.fill') }}
                    </a-button>
                </div>
            </form>
        </section>

        <a-modal
            v-if="demoAccount"
            v-model:open="isHelpOpen"
            centered
            destroy-on-close
            :title="t('login.help')"
            :width="420"
            :after-close="handleHelpClosed"
        >
            <div class="login-help">
                <p>{{ t('login.helpAccount') }}</p>
                <p>{{ t('login.helpRemember') }}</p>
            </div>
            <template #footer>
                <a-button type="primary" @click="fillDemoCredentials">{{ t('login.fill') }}</a-button>
            </template>
        </a-modal>
    </main>
</template>

<style scoped lang="scss">
.login-page {
    --page-inset: clamp(12px, 1.4vw, 26px);
    --panel-tint: color-mix(in srgb, var(--m-solid) 68%, #9970fd);

    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: var(--page-inset);
    min-height: 100vh;
    min-height: 100dvh;
    background: var(--m-surface);
}

.login-bar {
    position: absolute;
    inset: 0 0 auto;
    z-index: 1;
    padding: clamp(30px, 3.3vw, 60px) clamp(34px, 3.8vw, 72px);

    .m-brand {
        font-size: var(--m-font-heading);
        gap: 10px;
    }

    :deep(.m-brand svg) {
        width: 38px;
        height: 38px;
    }

    .m-theme-controls {
        gap: 8px;
    }
}

.login-hero,
.login-content {
    padding: 90px 36px 68px;
}

.login-hero {
    gap: clamp(20px, 4vh, 54px);
    padding-inline: 0;
    border-radius: clamp(20px, 2vw, 36px);
    background:
        radial-gradient(ellipse at 8% 20%, color-mix(in srgb, var(--panel-tint) 13%, transparent), transparent 64%),
        radial-gradient(ellipse at 94% 95%, color-mix(in srgb, var(--m-solid) 14%, transparent), transparent 60%),
        color-mix(in srgb, var(--panel-tint) 7%, var(--m-surface));
}

.login-caption {
    text-align: center;
    padding-inline: 20px;

    h2 {
        margin: 0 0 10px;
        font-size: clamp(var(--m-font-title), 2vw, var(--m-font-metric));
        letter-spacing: 0.02em;
    }

    p {
        margin: 0;
        color: var(--m-secondary);
        font-size: var(--m-font-lg);
    }
}

.login-form {
    width: min(100%, 404px);

    h1 {
        margin: 0;
        font-size: calc(var(--m-font-base) * 2.55);
    }

    label[for] {
        display: block;
        font-weight: var(--m-weight-semibold);
    }
}

.login-intro {
    margin: 8px 0 36px;
    color: var(--m-muted);
    font-size: var(--m-font-lg);
}

.password-label,
.login-options {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    column-gap: 10px;
}

.password-label {
    margin-top: 22px;

    span {
        color: var(--m-orange);
        font-size: var(--m-font-sm);
    }
}

.login-form .ant-input-affix-wrapper {
    margin-top: 9px;
    height: max(52px, 3.3em);
    padding-inline: 16px 8px;
    border-radius: 12px;
    gap: 12px;
    font-size: max(15px, var(--m-font-md));

    .field-icon,
    .m-icon-button {
        color: var(--m-muted);
    }

    &:focus-within .field-icon,
    .m-icon-button:hover {
        color: var(--m-primary);
    }

    &:has([aria-invalid='true']):focus-within {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--m-negative) 12%, transparent);
    }

    &:has([aria-invalid='true']) .field-icon {
        color: var(--m-negative);
    }

    :deep(.ant-input) {
        font-size: inherit;
    }

    :deep(input::-ms-reveal) {
        display: none;
    }
}

.login-error {
    display: flex;
    gap: 6px;
    align-items: center;
    color: var(--m-negative);
    margin-top: 6px;
    font-size: var(--m-font-sm);
    animation: m-panel-enter var(--m-motion-normal) var(--m-ease-out);
}

.login-options {
    color: var(--m-secondary);
    margin: 14px 0 22px;
    row-gap: 4px;

    .ant-btn {
        height: auto;
        padding: 0;
        min-height: var(--m-hit-size);
        color: var(--m-primary);
        font-weight: var(--m-weight-medium);

        &:hover {
            text-decoration: underline;
            text-underline-offset: 4px;
        }
    }
}

.login-submit {
    display: inline-flex;
    width: 100%;
    height: max(52px, 3em);
    gap: 10px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--m-solid) 92%, #161328);
    font-size: var(--m-font-lg);
    font-weight: var(--m-weight-semibold);
    box-shadow: 0 5px 14px color-mix(in srgb, var(--m-solid) 20%, transparent);

    .m-icon {
        transition: transform var(--m-motion-normal) var(--m-ease-out);
    }

    &:hover:not(:disabled) .m-icon {
        transform: translateX(4px);
    }

    &:disabled {
        cursor: wait;
        opacity: 1;
    }
}

.login-demo {
    margin-top: 28px;
    padding: 16px 18px;
    border-radius: var(--m-radius);
    background: color-mix(in srgb, var(--m-soft) 48%, var(--m-surface));

    strong {
        font-weight: var(--m-weight-semibold);
    }

    .ant-btn {
        height: auto;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        margin-left: auto;
        min-height: var(--m-hit-size);
        padding: 4px 12px;
        border: 1px solid color-mix(in srgb, var(--m-primary) 23%, transparent);
        background: var(--m-surface);
        color: var(--m-primary);
        font-weight: var(--m-weight-semibold);
        border-radius: var(--m-radius-md);

        &:hover:not(:disabled) {
            border-color: var(--m-primary);
            background: var(--m-soft);
        }
    }
}

.demo-icon {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    color: var(--m-primary);
    background: var(--m-soft);
    border-radius: 50%;
}

.demo-credentials {
    font-family: var(--m-font-mono);
    color: var(--m-secondary);
    margin-top: 1px;

    span {
        color: var(--m-muted);
    }
}

.login-help p {
    margin: 0;
    color: var(--m-secondary);

    + p {
        margin-top: 12px;
    }
}

@media (width > 820px) and (height <= 780px) {
    .login-bar {
        padding-block: calc(var(--page-inset) + 20px);
    }

    .login-content,
    .login-hero {
        padding-block: 68px 36px;
    }

    .login-intro {
        margin-bottom: 24px;
    }

    .login-demo {
        margin-top: 20px;
    }
}

@media (width <= 960px) {
    .login-content {
        padding-inline: 26px;
    }

    .demo-icon {
        display: none;
    }
}

@media (width <= 820px) {
    .login-page {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 0 22px 28px;
    }

    .login-bar {
        position: relative;
        width: 100%;
        padding: 16px 0;

        .m-brand {
            gap: 6px;
            font-size: var(--m-font-title);
        }

        :deep(.m-brand svg) {
            width: 32px;
            height: 32px;
        }

        .m-theme-controls {
            gap: 2px;
        }
    }

    .login-hero {
        width: min(100%, 404px);
        padding: 0;
        background: none;
        margin-block: auto 0;
    }

    .login-caption {
        display: none;
    }

    .login-content {
        width: 100%;
        margin-bottom: auto;
        padding: 12px 0 0;
    }

    .login-form h1 {
        text-align: center;
        font-size: var(--m-font-hero);
    }

    .login-intro {
        text-align: center;
        margin: 4px 0 22px;
    }

    .login-form .ant-input-affix-wrapper {
        margin-top: 6px;
        height: max(48px, 3em);
        font-size: max(16px, var(--m-font-md));
    }

    .password-label {
        margin-top: 16px;
    }

    .login-options {
        margin: 8px 0 14px;
    }

    .login-demo {
        margin-top: 20px;
        padding: 12px;
    }
}

@media (width <= 820px) and (height <= 540px) {
    .login-hero,
    .login-intro {
        display: none;
    }

    .login-form h1 {
        margin-bottom: 12px;
    }
}
</style>
