<script setup lang="ts">
import { ref } from 'vue';
import { useI18n, SysUiButton, SysUiMessage } from '@prism/ui';

const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const show = ref(true);
</script>

<template>
    <sys-ui-message v-model:open="show" :duration="0" :closable="false"
        >{{ label('列表有 3 条更新。', 'Three list updates are available.') }}
        <sys-ui-button variant="text" size="sm" @click="show = false">{{
            label('标为已读', 'Mark as read')
        }}</sys-ui-button>
    </sys-ui-message>
    <sys-ui-button v-if="!show" @click="show = true">{{ label('再次显示', 'Show again') }}</sys-ui-button>
</template>
