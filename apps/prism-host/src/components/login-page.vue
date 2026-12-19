<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { isRequestFailure } from '@prism/request';
import {
    SysUiBrandMark,
    SysUiButton,
    SysUiCheckbox,
    SysUiDialog,
    SysUiIcon,
    SysUiInput,
    SysUiThemeControls,
    useI18n,
} from '@prism/ui';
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
const usernameRef = ref<InstanceType<typeof SysUiInput>>();
const passwordRef = ref<InstanceType<typeof SysUiInput>>();
const submitRef = ref<HTMLButtonElement>();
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

function enterWorkspace() {
    if (!session.snapshot.value) {
        status.value = 'idle';
        password.value = '';
        isDemoFilled.value = false;
    } else if (!controller.signal.aborted) {
        void router.replace(returnPath(route.query.redirect, routeSources));
    }
}

async function retryRestore() {
    await session.retry();
    enterWorkspace();
}

function handleEdit() {
    loginErrorKey.value = '';
    isDemoFilled.value = false;
}

function handleRememberChange(remember: boolean) {
    if (!remember) {
        localStorage.removeItem(USERNAME_KEY);
    }
}

function handlePasswordKey(event: KeyboardEvent) {
    isCapsLockOn.value = event.getModifierState('CapsLock');
}

function handlePasswordBlur() {
    activeField.value = undefined;
    isCapsLockOn.value = false;
}

async function fillDemoCredentials() {
    if (!demoAccount || isBusy.value) {
        return;
    }
    isHelpOpen.value = false;
    isPasswordVisible.value = false;
    username.value = demoAccount.username;
    password.value = demoAccount.password;
    loginErrorKey.value = '';
    isDemoFilled.value = true;
    await nextTick();
    submitRef.value?.focus();
}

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
        <header class="login-bar">
            <sys-ui-brand-mark />
            <sys-ui-theme-controls />
        </header>

        <section class="login-hero">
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

        <section class="login-content">
            <div
                v-if="phase === 'failed' || phase === 'restoring' || phase === 'unconfigured'"
                class="login-form"
                role="status"
            >
                <h1>{{ t('common.login') }}</h1>
                <p class="login-intro">{{ t('login.' + phase) }}</p>
                <button v-if="phase === 'failed'" type="button" class="m-button login-submit" @click="retryRestore">
                    {{ t('module.retry') }}
                </button>
            </div>
            <form v-else class="login-form" novalidate :aria-busy="isBusy" @submit.prevent="handleLoginSubmit">
                <h1>{{ t('login.welcome') }}</h1>
                <p class="login-intro" role="status">
                    {{ t(logoutFailed ? 'login.logoutFailed' : expired ? 'login.expired' : 'login.subtitle') }}
                </p>

                <label for="username">{{ t('login.username') }}</label>
                <sys-ui-input
                    id="username"
                    ref="usernameRef"
                    v-model="username"
                    name="username"
                    autocomplete="username"
                    autocapitalize="none"
                    spellcheck="false"
                    :placeholder="t('login.userHint')"
                    :aria-invalid="isUsernameMissing"
                    :aria-describedby="isUsernameMissing ? 'username-error' : undefined"
                    :disabled="isBusy"
                    clearable
                    required
                    @change="handleEdit"
                    @focus="activeField = 'username'"
                    @blur="activeField = undefined"
                >
                    <template #prefix><sys-ui-icon name="user" size="lg" /></template>
                </sys-ui-input>
                <div v-if="isUsernameMissing" id="username-error" role="alert" class="login-error">
                    <sys-ui-icon name="error" size="sm" />{{ t('login.userHint') }}
                </div>

                <div class="password-label">
                    <label for="password">{{ t('login.password') }}</label>
                    <span v-if="isCapsLockOn" role="status">{{ t('login.capsLock') }}</span>
                </div>
                <sys-ui-input
                    id="password"
                    ref="passwordRef"
                    v-model="password"
                    name="password"
                    :type="isPasswordVisible ? 'text' : 'password'"
                    autocomplete="current-password"
                    autocapitalize="none"
                    spellcheck="false"
                    :placeholder="t('login.passwordHint')"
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
                    <template #prefix><sys-ui-icon name="lock" size="lg" /></template>
                    <template #suffix>
                        <button
                            type="button"
                            class="m-icon-button"
                            :disabled="isBusy"
                            :aria-label="isPasswordVisible ? t('login.hide') : t('login.show')"
                            @mousedown.prevent
                            @click="isPasswordVisible = !isPasswordVisible"
                        >
                            <sys-ui-icon :name="isPasswordVisible ? 'hidden' : 'eye'" size="lg" />
                        </button>
                    </template>
                </sys-ui-input>
                <div v-if="isPasswordMissing || loginErrorKey" id="password-error" role="alert" class="login-error">
                    <sys-ui-icon name="error" size="sm" />{{ t(loginErrorKey || 'login.passwordHint') }}
                </div>

                <div class="login-options">
                    <sys-ui-checkbox v-model="shouldRemember" :disabled="isBusy" @change="handleRememberChange">
                        {{ t('login.remember') }}
                    </sys-ui-checkbox>
                    <button v-if="demoAccount" type="button" :disabled="isBusy" @click="isHelpOpen = true">
                        {{ t('login.help') }}
                    </button>
                </div>

                <button
                    ref="submitRef"
                    type="submit"
                    class="m-button login-submit"
                    :disabled="isBusy"
                    aria-live="polite"
                >
                    <span v-if="status === 'submitting'" class="sys-ui-spinner" aria-hidden="true"></span>
                    <sys-ui-icon v-if="status === 'success'" name="check" size="lg" />
                    {{ t(signingOut ? 'login.signingOut' : isBusy ? 'login.' + status : 'common.login') }}
                    <sys-ui-icon v-if="!isBusy" name="arrow" size="lg" />
                </button>

                <div v-if="demoAccount" class="login-demo">
                    <span class="demo-icon"><sys-ui-icon name="mdi:rocket-launch-outline" size="xl" /></span>
                    <div>
                        <strong>{{ t('login.demo') }}</strong>
                        <div class="demo-credentials">
                            {{ demoAccount.username }} <span>/</span> {{ demoAccount.password }}
                        </div>
                    </div>
                    <button type="button" :disabled="isBusy" aria-live="polite" @click="fillDemoCredentials">
                        <sys-ui-icon v-if="isDemoFilled" name="check" size="sm" />
                        {{ t(isDemoFilled ? 'login.filled' : 'login.fill') }}
                    </button>
                </div>
            </form>
        </section>

        <sys-ui-dialog v-if="demoAccount" v-model:open="isHelpOpen" :title="t('login.help')" :width="420">
            <div class="login-help">
                <p>{{ t('login.helpAccount') }}</p>
                <p>{{ t('login.helpRemember') }}</p>
            </div>
            <template #footer>
                <sys-ui-button variant="primary" @click="fillDemoCredentials">{{ t('login.fill') }}</sys-ui-button>
            </template>
        </sys-ui-dialog>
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
    display: flex;
    align-items: center;
    justify-content: space-between;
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
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    min-width: 0;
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

.login-form .sys-ui-field {
    margin-top: 9px;
    height: max(52px, 3.3em);
    padding-inline: 16px 8px;
    border-radius: 12px;
    gap: 12px;
    font-size: max(15px, var(--m-font-md));

    > .m-icon,
    .m-icon-button {
        color: var(--m-muted);
    }

    &:focus-within > .m-icon,
    .m-icon-button:hover {
        color: var(--m-primary);
    }

    &:has([aria-invalid='true']):focus-within {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--m-negative) 12%, transparent);
    }

    &:has([aria-invalid='true']) > .m-icon {
        color: var(--m-negative);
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

    @media (forced-colors: none) {
        :deep(input) {
            display: grid;
            place-content: center;
            appearance: none;
            border: 1px solid var(--m-outline);
            background: var(--m-input);
            border-radius: 4px;
            transition: var(--m-transition-color);
        }

        :deep(input:hover) {
            border-color: var(--m-primary);
        }

        :deep(input:checked) {
            background: var(--m-solid);
            border-color: var(--m-solid);

            &::after {
                content: '';
                width: 0.35em;
                height: 0.66em;
                border: solid white;
                border-width: 0 2px 2px 0;
                transform: translateY(-0.08em) rotate(45deg);
            }
        }
    }

    button {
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
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    margin-top: 28px;
    padding: 16px 18px;
    border-radius: var(--m-radius);
    background: color-mix(in srgb, var(--m-soft) 48%, var(--m-surface));

    strong {
        font-weight: var(--m-weight-semibold);
    }

    button {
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

    .login-form .sys-ui-field {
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
