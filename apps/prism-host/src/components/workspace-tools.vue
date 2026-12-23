<script setup lang="ts">
import {
    Button as AButton,
    Popover as APopover,
    Modal as AModal,
    Switch as ASwitch,
    Radio as ARadio,
    RadioGroup as ARadioGroup,
} from 'ant-design-vue';
import { computed, onUnmounted, ref } from 'vue';
import { storeToRefs } from '@prism/stores';
import {
    defineAsyncView,
    useDialogFocus,
    useI18n,
    PrismAppearance,
    PrismLanguageMenu,
    languages,
    toggleThemeMode,
    theme,
    PrismIcon,
    type Locale,
} from '@prism/ui';
import type { ShellModule, ShellPage } from '@/modules/registry';
import { useMicroAppStore } from '@/stores/micro-app';
import { TIME_ZONES, usePreferencesStore } from '@/stores/preferences';
import { invalidatePage } from '@/runtime/qiankun';
import { useMenuPopover } from '@/composables/use-menu-popover';
import AccountTools from './account-tools.vue';

const { isMenuOpen, menuTriggerRef, getMenuContainer, closeMenu, handleMenuBlur, handleMenuEscape, handleMenuAction } =
    useMenuPopover();
const { t, locale } = useI18n();
const props = defineProps<{ module?: ShellModule; page?: ShellPage }>();
const isScreenLocked = defineModel<boolean>('locked', { required: true });
const emit = defineEmits<{ search: []; logout: [] }>();
const { isSidebarCollapsed, timeZone } = storeToRefs(usePreferencesStore());
const microApps = useMicroAppStore();
const diagnosticsView = import.meta.env.DEV ? defineAsyncView(() => import('./micro-diagnostics.vue')) : undefined;
const isDiagnosticsOpen = ref(false);
const diagnosticsTitleRef = ref<HTMLElement>();
const restoreDiagnosticsFocus = import.meta.env.DEV
    ? useDialogFocus(
          () => isDiagnosticsOpen.value,
          () => {
              diagnosticsTitleRef.value?.focus();
              return !!diagnosticsTitleRef.value;
          },
      )
    : undefined;
const isSettingsOpen = ref(false);
const isTimeZoneDialogOpen = ref(false);
const draftTimeZone = ref(timeZone.value);
const isFullscreen = ref(!!document.fullscreenElement);
const isFullscreenErrorOpen = ref(false);
const isDarkMode = computed(() => theme.value.mode === 'dark');
const settingsLabel = computed(() => t('shell.preferences'));
const searchLabel = computed(() => t('search.title'));
const zoneLabel = computed(() => t('shell.zone'));
const themeLabel = computed(() => (isDarkMode.value ? t('ui.toLight') : t('ui.toDark')));
const fullscreenLabel = computed(() => (isFullscreen.value ? t('shell.exitFullscreen') : t('shell.fullscreen')));
const refreshLabel = computed(() => t('shell.refresh'));
const moduleStatus = computed(() => props.module && microApps.status.get(props.module.name));
const standaloneUrl = computed(() => {
    if (props.module?.kind !== 'micro') {
        return;
    }
    const relativePath = props.page?.path.slice(props.module.basePath.length + 1) ?? '';
    return new URL(relativePath, props.module.entry).href;
});

/** 从工具栏或账号菜单打开同一个工作区偏好对话框。 */
function openSettings() {
    isSettingsOpen.value = true;
}

/** 在窄屏菜单中切换语言后收起弹层，并将焦点还给工具按钮。 */
function selectLanguage(languageCode: Locale) {
    locale.value = languageCode;
    closeMenu();
}

/** 选择时只修改草稿，取消、遮罩和 Escape 均不应写入偏好。 */
function openTimeZoneDialog() {
    draftTimeZone.value = timeZone.value;
    isTimeZoneDialogOpen.value = true;
}

/** 确认后将时区草稿写入持久化偏好，并关闭时区对话框。 */
function applyTimeZone() {
    timeZone.value = draftTimeZone.value;
    isTimeZoneDialogOpen.value = false;
}

/** 按浏览器实际全屏状态更新工具栏，兼容 Esc 或系统操作退出全屏。 */
function handleFullscreenChange() {
    isFullscreen.value = !!document.fullscreenElement;
}
document.addEventListener('fullscreenchange', handleFullscreenChange);
onUnmounted(() => document.removeEventListener('fullscreenchange', handleFullscreenChange));
/** 请求浏览器进入或退出全屏，操作失败时打开错误提示。 */
async function toggleFullscreen() {
    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
        } else {
            await document.documentElement.requestFullscreen();
        }
    } catch {
        isFullscreenErrorOpen.value = true;
    }
}

/** 内置页或已就绪的微应用页面只做局部刷新，其他情况重新加载宿主。 */
function refreshCurrentPage() {
    if (props.page && (props.module?.kind === 'host' || moduleStatus.value === 'ready')) {
        invalidatePage(props.page.path, microApps);
    } else {
        window.location.reload();
    }
}

const toolbarActions = computed(
    () =>
        [
            ...(import.meta.env.DEV
                ? [
                      {
                          icon: 'activity' as const,
                          label: t('diagnostics.title'),
                          action: () => (isDiagnosticsOpen.value = true),
                      },
                  ]
                : []),
            { icon: 'clock', label: zoneLabel.value, action: openTimeZoneDialog },
            {
                icon: isFullscreen.value ? 'minimize' : 'fullscreen',
                label: fullscreenLabel.value,
                action: toggleFullscreen,
            },
            { icon: 'refresh', label: refreshLabel.value, action: refreshCurrentPage },
        ] as const,
);
</script>

<template>
    <a-button
        class="m-icon-button search-trigger"
        type="text"
        :aria-label="searchLabel"
        :title="searchLabel"
        @click="emit('search')"
    >
        <prism-icon name="search" /><span>{{ t('search.button') }}</span
        ><kbd>Ctrl K</kbd>
    </a-button>
    <a-button
        type="text"
        class="m-icon-button tool-wide"
        :aria-label="settingsLabel"
        :title="settingsLabel"
        @click="openSettings"
    >
        <prism-icon name="settings" />
    </a-button>
    <a-button
        type="text"
        class="m-icon-button m-theme-toggle"
        :aria-label="themeLabel"
        :title="themeLabel"
        @click="toggleThemeMode"
    >
        <prism-icon :name="isDarkMode ? 'sun' : 'moon'" />
    </a-button>
    <prism-language-menu class="tool-wide" />
    <a-button
        v-for="item in toolbarActions"
        :key="item.icon"
        type="text"
        class="m-icon-button tool-wide"
        :title="item.label"
        :aria-label="item.label"
        @click="item.action"
    >
        <prism-icon :name="item.icon" />
    </a-button>
    <div class="tool-small relative" @focusout="handleMenuBlur" @keydown.esc="handleMenuEscape">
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
                :title="t('shell.more')"
                :aria-label="t('shell.more')"
                :aria-expanded="isMenuOpen"
                ><prism-icon name="more"
            /></a-button>
            <template #content>
                <div class="tool-small-panel">
                    <a-button class="tool-option" type="text" @click="handleMenuAction(openSettings)">
                        <prism-icon name="settings" />{{ settingsLabel }}
                    </a-button>
                    <a-button
                        v-for="(languageName, languageCode) in languages"
                        :key="languageCode"
                        class="tool-option"
                        type="text"
                        :lang="languageCode"
                        :aria-pressed="locale === languageCode"
                        @click="selectLanguage(languageCode)"
                    >
                        <prism-icon name="languages" />{{ languageName }}
                    </a-button>
                    <a-button
                        v-for="item in toolbarActions"
                        :key="item.icon"
                        class="tool-option"
                        type="text"
                        @click="handleMenuAction(item.action)"
                    >
                        <prism-icon :name="item.icon" />{{ item.label }}
                    </a-button>
                </div>
            </template>
        </a-popover>
    </div>
    <account-tools
        v-model:locked="isScreenLocked"
        :time-zone="timeZone"
        @logout="emit('logout')"
        @settings="openSettings"
    />
    <a-modal
        v-if="diagnosticsView"
        v-model:open="isDiagnosticsOpen"
        centered
        destroy-on-close
        :footer="null"
        :after-close="restoreDiagnosticsFocus"
        :focus-trigger-after-close="false"
        :width="680"
    >
        <template #title
            ><span ref="diagnosticsTitleRef" tabindex="-1">{{ t('diagnostics.title') }}</span></template
        >
        <component :is="diagnosticsView" />
    </a-modal>
    <a-modal v-model:open="isSettingsOpen" centered destroy-on-close :footer="null" :title="settingsLabel" :width="420">
        <div class="grid grid-cols-1 justify-items-start gap-4">
            <prism-appearance />
            <label class="flex items-center gap-2"
                ><a-switch :checked="isDarkMode" :aria-label="t('ui.dark')" @change="toggleThemeMode()" />{{
                    t('ui.dark')
                }}</label
            >
            <label class="desktop-nav flex items-center gap-2"
                ><a-switch v-model:checked="isSidebarCollapsed" :aria-label="t('shell.collapse')" />{{
                    t('shell.collapse')
                }}</label
            >
            <div v-if="module" class="module-details">
                <span>{{
                    module.kind === 'host'
                        ? t('shell.native')
                        : moduleStatus === 'ready'
                          ? t('shell.mounted')
                          : moduleStatus === 'error'
                            ? t('shell.failed')
                            : t('shell.loading')
                }}</span>
                <a v-if="standaloneUrl" :href="standaloneUrl" target="_blank" rel="noopener noreferrer"
                    >{{ t('shell.standalone') }} <prism-icon name="external" size="sm"
                /></a>
            </div>
        </div>
    </a-modal>
    <a-modal v-model:open="isTimeZoneDialogOpen" centered destroy-on-close :width="400" :title="zoneLabel">
        <a-radio-group v-model:value="draftTimeZone" name="time-zone" class="w-full" :aria-label="zoneLabel">
            <a-radio v-for="zone in TIME_ZONES" :key="zone" class="zone-option" :value="zone">{{ zone }}</a-radio>
        </a-radio-group>
        <template #footer>
            <a-button @click="isTimeZoneDialogOpen = false">{{ t('ui.cancel') }}</a-button>
            <a-button type="primary" @click="applyTimeZone">{{ t('ui.confirm') }}</a-button>
        </template>
    </a-modal>
    <a-modal
        v-model:open="isFullscreenErrorOpen"
        centered
        destroy-on-close
        :footer="null"
        :width="480"
        :title="fullscreenLabel"
    >
        {{ t('shell.fullscreenError') }}
    </a-modal>
</template>

<style scoped lang="scss">
.m-icon-button.search-trigger {
    border-radius: 20px;
    background: var(--m-bg);
    color: var(--m-muted);
    font-size: var(--m-font-sm);
    min-height: 32px;
    margin-right: 6px;
    padding-inline: 12px 8px;

    kbd {
        font-size: var(--m-font-xs);
        line-height: 1.5;
        margin-left: 16px;
        background: var(--m-surface);
        border: 1px solid var(--m-line);
        padding-inline: 5px;
        border-radius: var(--m-radius-sm);
    }
}

.tool-small {
    display: none;
}

.tool-small-panel {
    min-width: 154px;
    padding: 6px;
    max-height: calc(100dvh - 72px);
    overflow: auto;
    white-space: nowrap;
}

.tool-option,
.zone-option,
.module-details,
.module-details a {
    display: flex;
    align-items: center;
    gap: 10px;
}

.zone-option {
    margin-inline-end: 0;
    color: var(--m-text);
}

.tool-option,
.zone-option {
    height: auto;
    padding: 9px 12px;
    width: 100%;
    border-radius: var(--m-radius-sm);
    cursor: pointer;

    &:hover {
        background: var(--m-hover);
    }

    &[aria-pressed='true'],
    &.ant-radio-wrapper-checked {
        background: var(--m-soft);
        color: var(--m-primary);
    }
}

.module-details {
    justify-content: space-between;
    width: 100%;
    color: var(--m-muted);
    padding-top: 12px;
    border-top: 1px solid var(--m-line);
}

@media (width <= 1120px) {
    .m-icon-button.search-trigger {
        padding: 0;
        background: transparent;
        margin-right: 0;

        span,
        kbd {
            display: none;
        }
    }
}

@media (width <= 820px) {
    .topbar .tool-wide {
        display: none;
    }

    .tool-small {
        display: flex;
    }

    .desktop-nav {
        display: none;
    }
}
</style>
