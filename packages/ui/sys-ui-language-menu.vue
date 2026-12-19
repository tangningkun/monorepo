<script setup lang="ts">
import { languages, useI18n, type Locale } from './i18n';
import SysUiIcon from './sys-ui-icon.vue';
import SysUiPopover from './sys-ui-popover.vue';

const { locale, t } = useI18n();

function selectLanguage(languageCode: Locale, closeMenu: () => void) {
    locale.value = languageCode;
    closeMenu();
}
</script>

<template>
    <sys-ui-popover :label="t('ui.language')">
        <template #trigger><sys-ui-icon name="languages" /></template>
        <template #default="{ close }">
            <button
                v-for="(languageName, languageCode) in languages"
                :key="languageCode"
                class="language-option"
                :lang="languageCode"
                type="button"
                :aria-pressed="locale === languageCode"
                @click="selectLanguage(languageCode, close)"
            >
                {{ languageName }}<sys-ui-icon v-if="locale === languageCode" name="check" size="sm" />
            </button>
        </template>
    </sys-ui-popover>
</template>

<style scoped lang="scss">
.language-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 8em;
    padding: 8px 12px;
    border-radius: var(--m-radius-sm);

    &:hover {
        background: var(--m-hover);
    }

    &[aria-pressed='true'] {
        background: var(--m-soft);
        color: var(--m-primary);
    }
}
</style>
