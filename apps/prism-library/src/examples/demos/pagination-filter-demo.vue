<script setup lang="ts">
import { computed, ref } from 'vue';
import { Checkbox as ACheckbox, Pagination as APagination } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const page = ref(4);
const unreadOnly = ref(false);
const messages = Array.from({ length: 11 }, (_, index) => index + 1);
const filtered = computed(() => (unreadOnly.value ? messages.filter((id) => id % 3 === 0) : messages));
const pageSize = 3;
const visible = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize));
</script>

<template>
    <a-checkbox v-model:checked="unreadOnly" @change="page = 1">{{
        locale === 'en' ? 'Unread only' : '仅未读'
    }}</a-checkbox>
    <a-pagination
        v-model:current="page"
        :total="filtered.length"
        :page-size="pageSize"
        :show-size-changer="false"
        size="small"
        :show-total="(total) => `${locale === 'en' ? 'Messages:' : '消息总数：'} ${total}`"
    />
    <output>{{ locale === 'en' ? 'Message IDs:' : '消息编号：' }} {{ visible.join(', ') }}</output>
</template>
