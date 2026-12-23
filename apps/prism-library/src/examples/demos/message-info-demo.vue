<script setup lang="ts">
import { ref } from 'vue';
import { Alert as AAlert, Button as AButton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择列表更新提示和按钮的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const show = ref(true);
</script>

<template>
    <a-alert
        v-if="show"
        type="info"
        show-icon
        :message="label('列表有 3 条更新。', 'Three list updates are available.')"
    >
        <template #action>
            <a-button type="text" size="small" @click="show = false">{{ label('标为已读', 'Mark as read') }}</a-button>
        </template>
    </a-alert>
    <a-button v-if="!show" @click="show = true">{{ label('再次显示', 'Show again') }}</a-button>
</template>
