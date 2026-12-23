<script setup lang="ts">
import { Button as AButton, Popover as APopover } from 'ant-design-vue';
import { computed } from 'vue';
import { theme, toggleThemeMode } from './index';
import { useI18n } from '../locales';
import PrismAppearance from './appearance';
import PrismLanguageMenu from '../locales/prism-language-menu.vue';
import PrismIcon from '../icons/prism-icon.vue';

const isDarkMode = computed(() => theme.value.mode === 'dark');
const { t } = useI18n();
const themeToggleLabel = computed(() => t(isDarkMode.value ? 'ui.toLight' : 'ui.toDark'));
</script>

<template>
    <div class="m-theme-controls">
        <prism-language-menu />
        <a-popover trigger="click" placement="bottomRight" destroy-tooltip-on-hide>
            <template #content><prism-appearance /></template>
            <a-button type="text" class="m-icon-button" :aria-label="t('ui.appearance')" :title="t('ui.appearance')">
                <prism-icon name="palette" size="lg" />
            </a-button>
        </a-popover>
        <a-button
            type="text"
            class="m-icon-button m-theme-toggle"
            :title="themeToggleLabel"
            :aria-label="themeToggleLabel"
            @click="toggleThemeMode"
        >
            <prism-icon :name="isDarkMode ? 'sun' : 'moon'" size="lg" />
        </a-button>
    </div>
</template>
