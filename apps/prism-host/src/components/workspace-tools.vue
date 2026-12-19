<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { storeToRefs } from '@prism/stores';
import {
    useI18n,
    SysUiAppearance,
    SysUiLanguageMenu,
    languages,
    toggleThemeMode,
    theme,
    SysUiButton,
    SysUiDialog,
    SysUiIcon,
    SysUiPopover,
    SysUiSwitch,
    type Locale,
} from '@prism/ui';
import type { ShellModule, ShellPage } from '@/modules/registry';
import { useMicroAppStore } from '@/stores/micro-app';
import { TIME_ZONES, usePreferencesStore } from '@/stores/preferences';
import { invalidatePage } from '@/utils/qiankun';
import AccountTools from './account-tools.vue';

const { t, locale } = useI18n();
const props = defineProps<{ module?: ShellModule; page?: ShellPage }>();
const isScreenLocked = defineModel<boolean>('locked', { required: true });
const emit = defineEmits<{ search: []; logout: [] }>();
const { isSidebarCollapsed, timeZone } = storeToRefs(usePreferencesStore());
const microApps = useMicroAppStore();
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
const closeLabel = computed(() => t('ui.closeDialog'));
const moduleStatus = computed(() => props.module && microApps.status.get(props.module.name));
const standaloneUrl = computed(() => {
    if (props.module?.kind !== 'micro') {
        return;
    }
    const relativePath = props.page?.path.slice(props.module.basePath.length + 1) ?? '';
    return new URL(relativePath, props.module.entry).href;
});

function openSettings() {
    isSettingsOpen.value = true;
}

function selectLanguage(languageCode: Locale, closeMenu: () => void) {
    locale.value = languageCode;
    closeMenu();
}

function handleToolbarAction(action: () => void, closeMenu: () => void) {
    closeMenu();
    action();
}

/** 选择时只修改草稿，取消、遮罩和 Escape 均不应写入偏好。 */
function openTimeZoneDialog() {
    draftTimeZone.value = timeZone.value;
    isTimeZoneDialogOpen.value = true;
}

function applyTimeZone() {
    timeZone.value = draftTimeZone.value;
    isTimeZoneDialogOpen.value = false;
}

// 浏览器可以通过 Esc 或系统操作退出全屏，必须以 fullscreenchange 为准。
function handleFullscreenChange() {
    isFullscreen.value = !!document.fullscreenElement;
}
document.addEventListener('fullscreenchange', handleFullscreenChange);
onUnmounted(() => document.removeEventListener('fullscreenchange', handleFullscreenChange));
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
    <button
        class="m-icon-button search-trigger"
        type="button"
        :aria-label="searchLabel"
        :title="searchLabel"
        @click="emit('search')"
    >
        <sys-ui-icon name="search" /><span>{{ t('search.button') }}</span
        ><kbd>Ctrl K</kbd>
    </button>
    <button
        type="button"
        class="m-icon-button tool-wide"
        :aria-label="settingsLabel"
        :title="settingsLabel"
        @click="openSettings"
    >
        <sys-ui-icon name="settings" />
    </button>
    <button
        type="button"
        class="m-icon-button m-theme-toggle"
        :aria-label="themeLabel"
        :title="themeLabel"
        @click="toggleThemeMode"
    >
        <sys-ui-icon :name="isDarkMode ? 'sun' : 'moon'" />
    </button>
    <sys-ui-language-menu class="tool-wide" />
    <button
        v-for="item in toolbarActions"
        :key="item.icon"
        type="button"
        class="m-icon-button tool-wide"
        :title="item.label"
        :aria-label="item.label"
        @click="item.action"
    >
        <sys-ui-icon :name="item.icon" />
    </button>
    <sys-ui-popover class="tool-small" :label="t('shell.more')">
        <template #trigger><sys-ui-icon name="more" /></template>
        <template #default="{ close }">
            <button class="tool-option" type="button" @click="handleToolbarAction(openSettings, close)">
                <sys-ui-icon name="settings" />{{ settingsLabel }}
            </button>
            <button
                v-for="(languageName, languageCode) in languages"
                :key="languageCode"
                class="tool-option"
                type="button"
                :lang="languageCode"
                :aria-pressed="locale === languageCode"
                @click="selectLanguage(languageCode, close)"
            >
                <sys-ui-icon name="languages" />{{ languageName }}
            </button>
            <button
                v-for="item in toolbarActions"
                :key="item.icon"
                class="tool-option"
                type="button"
                @click="handleToolbarAction(item.action, close)"
            >
                <sys-ui-icon :name="item.icon" />{{ item.label }}
            </button>
        </template>
    </sys-ui-popover>
    <account-tools
        v-model:locked="isScreenLocked"
        :time-zone="timeZone"
        @logout="emit('logout')"
        @settings="openSettings"
    />
    <sys-ui-dialog v-model:open="isSettingsOpen" :title="settingsLabel" :close-label="closeLabel" :width="420">
        <div class="preferences">
            <sys-ui-appearance />
            <sys-ui-switch :model-value="isDarkMode" @change="toggleThemeMode()">{{ t('ui.dark') }}</sys-ui-switch>
            <sys-ui-switch v-model="isSidebarCollapsed" class="desktop-nav">{{ t('shell.collapse') }}</sys-ui-switch>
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
                    >{{ t('shell.standalone') }} <sys-ui-icon name="external" size="sm"
                /></a>
            </div>
        </div>
    </sys-ui-dialog>
    <sys-ui-dialog v-model:open="isTimeZoneDialogOpen" :width="400" :title="zoneLabel" :close-label="closeLabel">
        <label v-for="zone in TIME_ZONES" :key="zone" class="zone-option">
            <input v-model="draftTimeZone" type="radio" name="time-zone" :value="zone" />{{ zone }}
        </label>
        <template #footer>
            <sys-ui-button @click="isTimeZoneDialogOpen = false">{{ t('ui.cancel') }}</sys-ui-button>
            <sys-ui-button variant="primary" @click="applyTimeZone">{{ t('ui.confirm') }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
    <sys-ui-dialog v-model:open="isFullscreenErrorOpen" :title="fullscreenLabel" :close-label="closeLabel">
        {{ t('shell.fullscreenError') }}
    </sys-ui-dialog>
</template>

<style scoped lang="scss">
.search-trigger {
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

    :deep(.m-popover-panel) {
        min-width: 154px;
        padding: 6px;
    }
}

.tool-option,
.zone-option,
.module-details,
.module-details a {
    display: flex;
    align-items: center;
    gap: 10px;
}

.tool-option,
.zone-option {
    padding: 9px 12px;
    width: 100%;
    border-radius: var(--m-radius-sm);
    cursor: pointer;

    &:hover {
        background: var(--m-hover);
    }

    &[aria-pressed='true'],
    &:has(input:checked) {
        background: var(--m-soft);
        color: var(--m-primary);
    }
}

.preferences {
    display: grid;
    justify-items: start;
    gap: 16px;
    grid-template-columns: minmax(0, 1fr);
}

.module-details {
    justify-content: space-between;
    width: 100%;
    color: var(--m-muted);
    padding-top: 12px;
    border-top: 1px solid var(--m-line);
}

@media (width <= 1120px) {
    .search-trigger {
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
    .tool-wide {
        display: none;
    }

    .tool-small {
        display: flex;

        :deep(.m-popover-panel) {
            max-height: calc(100dvh - 72px);
            overflow: auto;
            white-space: nowrap;
        }
    }
}
</style>
