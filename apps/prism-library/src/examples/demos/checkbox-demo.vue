<script setup lang="ts">
import { computed, ref } from 'vue';
import { Checkbox as ACheckbox } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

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
    <a-checkbox v-model:checked="areAllEnabled" :indeterminate="isEmailEnabled !== isSmsEnabled">
        {{ locale === 'en' ? 'Select all' : '全选' }}
    </a-checkbox>
    <a-checkbox v-model:checked="isEmailEnabled">{{ locale === 'en' ? 'Email' : '邮件' }}</a-checkbox>
    <a-checkbox v-model:checked="isSmsEnabled">{{ locale === 'en' ? 'SMS' : '短信' }}</a-checkbox>
</template>
