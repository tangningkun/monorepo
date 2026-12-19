<script setup lang="ts">
import { ref } from 'vue';
import { SysUiCheckbox, SysUiLoading, SysUiSwitch, useI18n } from '@prism/ui';

const INDICATOR_DELAY_MS = 200;
const { locale } = useI18n();
const isLoading = ref(true);
const isBlocking = ref(true);
const isReviewed = ref(false);
</script>

<template>
    <sys-ui-switch v-model="isLoading">{{ locale === 'en' ? 'Loading' : '加载中' }}</sys-ui-switch>
    <sys-ui-switch v-model="isBlocking">{{ locale === 'en' ? 'Block interaction' : '阻止交互' }}</sys-ui-switch>
    <sys-ui-loading :active="isLoading" :delay="INDICATOR_DELAY_MS" :blocking="isBlocking">
        <div class="m-card">
            <sys-ui-checkbox v-model="isReviewed">{{ locale === 'en' ? 'Reviewed' : '已审核' }}</sys-ui-checkbox>
        </div>
    </sys-ui-loading>
</template>
