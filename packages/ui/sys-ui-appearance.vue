<script setup lang="ts">
import { useI18n } from './i18n';
import { accents, changeFontSize, changeTheme, fontSize, fontSizes, theme } from './theme';
import SysUiIcon from './sys-ui-icon.vue';

const { t } = useI18n();

function handleFontSizeChange(event: Event) {
    changeFontSize((event.currentTarget as HTMLSelectElement).value);
}
</script>

<template>
    <div class="appearance">
        <strong>{{ t('ui.accent') }}</strong>
        <div class="m-swatches" role="group" :aria-label="t('ui.accent')">
            <button
                v-for="accent in accents"
                :key="accent.color"
                type="button"
                :style="{ background: accent.color }"
                :title="t(`ui.colors.${accent.id}`)"
                :aria-label="t(`ui.colors.${accent.id}`)"
                :aria-pressed="theme.accent.color === accent.color"
                @click="changeTheme(theme.mode, accent.color)"
            >
                <sys-ui-icon v-if="theme.accent.color === accent.color" name="check" size="sm" />
            </button>
        </div>
        <label>
            <strong>{{ t('ui.fontSize') }}</strong>
            <select class="m-input" :value="fontSize" @change="handleFontSizeChange">
                <option v-for="(px, name) in fontSizes" :key="name" :value="px">
                    {{ t(`ui.sizes.${name}`) }} · {{ px }} px
                </option>
            </select>
        </label>
    </div>
</template>

<style scoped lang="scss">
.appearance {
    width: 100%;
    min-width: 0;
}

label {
    display: grid;
    gap: 8px;
    margin-top: 16px;
}
</style>
