<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Form as AForm, Input as AInput } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const nickname = ref('');
const savedName = ref('');
</script>

<template>
    <a-form
        class="flex min-w-0 flex-wrap items-center gap-2.5 wrap-anywhere"
        @submit="savedName = nickname.trim()"
        @reset.prevent="nickname = savedName"
    >
        <a-input
            v-model:value="nickname"
            class="flex-[1_1_14em]"
            :aria-label="locale === 'en' ? 'Display name' : '显示名称'"
            :placeholder="locale === 'en' ? 'Display name' : '显示名称'"
            :maxlength="24"
        />
        <a-button html-type="submit" type="primary" :disabled="!nickname.trim()">
            {{ locale === 'en' ? 'Save' : '保存' }}
        </a-button>
        <a-button html-type="reset">{{ locale === 'en' ? 'Revert' : '还原' }}</a-button>
        <output class="pt-0!">{{ locale === 'en' ? 'Saved name:' : '已保存的名称：' }} {{ savedName || '—' }}</output>
    </a-form>
</template>
