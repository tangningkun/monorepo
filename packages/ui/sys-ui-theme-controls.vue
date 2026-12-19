<script setup lang="ts">
import { computed } from 'vue';
import { theme, toggleThemeMode } from './theme';
import { useI18n } from './i18n';
import SysUiAppearance from './sys-ui-appearance.vue';
import SysUiLanguageMenu from './sys-ui-language-menu.vue';
import SysUiIcon from './sys-ui-icon.vue';
import SysUiPopover from './sys-ui-popover.vue';

const isDarkMode = computed(() => theme.value.mode === 'dark');
const { t } = useI18n();
const themeToggleLabel = computed(() => t(isDarkMode.value ? 'ui.toLight' : 'ui.toDark'));
</script>

<template>
    <div class="m-theme-controls">
        <sys-ui-language-menu />
        <sys-ui-popover :label="t('ui.appearance')">
            <template #trigger><sys-ui-icon name="palette" size="lg" /></template>
            <sys-ui-appearance />
        </sys-ui-popover>
        <button
            type="button"
            class="m-icon-button m-theme-toggle"
            :title="themeToggleLabel"
            :aria-label="themeToggleLabel"
            @click="toggleThemeMode"
        >
            <sys-ui-icon :name="isDarkMode ? 'sun' : 'moon'" size="lg" />
        </button>
    </div>
</template>
