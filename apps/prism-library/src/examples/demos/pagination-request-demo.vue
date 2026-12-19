<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { SysUiPagination, useI18n } from '@prism/ui';

const { locale } = useI18n();
const loading = ref(false);
const request = ref('offset=0&limit=5');
let timer: ReturnType<typeof setTimeout>;

function fetchPage({ page, pageSize }: { page: number; pageSize: number }) {
    request.value = `offset=${(page - 1) * pageSize}&limit=${pageSize}`;
    loading.value = true;
    timer = setTimeout(() => {
        loading.value = false;
    }, 900);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <sys-ui-pagination
        :total="58"
        :default-page-size="5"
        :page-sizes="[5, 10]"
        :disabled="loading"
        @change="fetchPage"
    />
    <output>
        <template v-if="loading">{{ locale === 'en' ? 'Loading:' : '请求中：' }}</template>
        <template v-else>{{ locale === 'en' ? 'Last request:' : '最近请求：' }}</template>
        <code>{{ request }}</code>
    </output>
</template>
