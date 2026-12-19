<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiCheckbox, SysUiPagination, useI18n } from '@prism/ui';

const { locale } = useI18n();
const page = ref(4);
const unreadOnly = ref(false);
const messages = Array.from({ length: 11 }, (_, index) => index + 1);
const filtered = computed(() => (unreadOnly.value ? messages.filter((id) => id % 3 === 0) : messages));
const pageSize = 3;
const visible = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize));
</script>

<template>
    <sys-ui-checkbox v-model="unreadOnly">{{ locale === 'en' ? 'Unread only' : '仅未读' }}</sys-ui-checkbox>
    <sys-ui-pagination v-model:page="page" :total="filtered.length" :page-size="pageSize" :page-sizes="[]" size="sm">
        <template #total="{ total }">{{ locale === 'en' ? 'Messages:' : '消息总数：' }} {{ total }}</template>
    </sys-ui-pagination>
    <output>{{ locale === 'en' ? 'Message IDs:' : '消息编号：' }} {{ visible.join(', ') }}</output>
</template>
