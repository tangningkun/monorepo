<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const nickname = ref('');
const savedName = ref('');
</script>

<template>
    <form @submit.prevent="savedName = nickname.trim()" @reset.prevent="nickname = savedName">
        <sys-ui-input
            v-model="nickname"
            :aria-label="locale === 'en' ? 'Display name' : '显示名称'"
            :placeholder="locale === 'en' ? 'Display name' : '显示名称'"
            :max-length="24"
        />
        <sys-ui-button native-type="submit" variant="primary" :disabled="!nickname.trim()">
            {{ locale === 'en' ? 'Save' : '保存' }}
        </sys-ui-button>
        <sys-ui-button native-type="reset">{{ locale === 'en' ? 'Revert' : '还原' }}</sys-ui-button>
        <output>{{ locale === 'en' ? 'Saved name:' : '已保存的名称：' }} {{ savedName || '—' }}</output>
    </form>
</template>

<style scoped lang="scss">
form {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    min-width: 0;
    overflow-wrap: anywhere;
}

.sys-ui-field {
    flex: 1 1 14em;
}
</style>
