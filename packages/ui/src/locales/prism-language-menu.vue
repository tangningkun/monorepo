<script setup lang="ts">
import { Button as AButton, Dropdown as ADropdown } from 'ant-design-vue';
import { languages, resolveLocale, useI18n } from './index';
import { defineAsyncView } from '../foundation/async-view';
import PrismIcon from '../icons/prism-icon.vue';

const aMenu = defineAsyncView(() => import('ant-design-vue/es/menu'));
const items = Object.entries(languages).map(([key, label]) => ({ key, label, lang: key }));
const { locale, t } = useI18n();
</script>

<template>
    <a-dropdown :trigger="['click']" placement="bottomRight" destroy-popup-on-hide>
        <a-button type="text" class="m-icon-button" :aria-label="t('ui.language')" :title="t('ui.language')">
            <prism-icon name="languages" />
        </a-button>
        <template #overlay>
            <a-menu
                :items="items"
                :selected-keys="[locale]"
                class="min-w-32"
                @click="locale = resolveLocale(String($event.key))"
            />
        </template>
    </a-dropdown>
</template>
