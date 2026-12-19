<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiCheckbox, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isEmailEnabled = ref(true);
const isSmsEnabled = ref(false);
const areAllEnabled = computed({
    get: () => isEmailEnabled.value && isSmsEnabled.value,
    set: (isEnabled: boolean) => {
        isEmailEnabled.value = isEnabled;
        isSmsEnabled.value = isEnabled;
    },
});
</script>

<template>
    <sys-ui-checkbox v-model="areAllEnabled" :indeterminate="isEmailEnabled !== isSmsEnabled">
        {{ locale === 'en' ? 'Select all' : '全选' }}
    </sys-ui-checkbox>
    <sys-ui-checkbox v-model="isEmailEnabled">{{ locale === 'en' ? 'Email' : '邮件' }}</sys-ui-checkbox>
    <sys-ui-checkbox v-model="isSmsEnabled">{{ locale === 'en' ? 'SMS' : '短信' }}</sys-ui-checkbox>
</template>
