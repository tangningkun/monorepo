<script setup lang="ts">
import { ref } from 'vue';
import { Switch as ASwitch } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isPreviewVisible = ref(true);
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="isPreviewVisible">
            <template #checkedChildren><prism-icon name="eye" size="xxs" /></template>
            <template #unCheckedChildren><prism-icon name="hidden" size="xxs" /></template> </a-switch
        >{{ locale === 'en' ? 'Show preview' : '显示预览' }}
    </label>
    <output>{{ isPreviewVisible ? 'Prism Web' : '•••••' }}</output>
</template>
