<script setup lang="ts">
import { Button as AButton, Select as ASelect, SelectOption as ASelectOption } from 'ant-design-vue';
import { useI18n } from '../locales';
import { accents, changeFontSize, changeTheme, fontSize, fontSizes, theme } from './index';
import PrismIcon from '../icons/prism-icon.vue';

const { t } = useI18n();
</script>

<template>
    <div class="w-full min-w-0">
        <strong>{{ t('ui.accent') }}</strong>
        <div class="m-swatches" role="group" :aria-label="t('ui.accent')">
            <a-button
                v-for="accent in accents"
                :key="accent.color"
                type="text"
                :style="{ background: accent.color }"
                :title="t(`ui.colors.${accent.id}`)"
                :aria-label="t(`ui.colors.${accent.id}`)"
                :aria-pressed="theme.accent.color === accent.color"
                @click="changeTheme(theme.mode, accent.color)"
            >
                <prism-icon v-if="theme.accent.color === accent.color" name="check" size="sm" />
            </a-button>
        </div>
        <label class="mt-4 grid gap-2">
            <strong>{{ t('ui.fontSize') }}</strong>
            <a-select
                :aria-label="t('ui.fontSize')"
                :value="fontSize"
                :get-popup-container="(trigger) => trigger.closest('.ant-popover') || trigger"
                @change="changeFontSize(Number($event))"
            >
                <a-select-option v-for="(px, name) in fontSizes" :key="name" :value="px">
                    {{ t(`ui.sizes.${name}`) }} · {{ px }} px
                </a-select-option>
            </a-select>
        </label>
    </div>
</template>
