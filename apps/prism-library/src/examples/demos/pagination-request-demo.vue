<script setup lang="ts">
import { onBeforeUnmount, onDeactivated, ref } from 'vue';
import { Pagination as APagination } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const loading = ref(false);
const request = ref('offset=0&limit=5');
let timer: ReturnType<typeof setTimeout>;

/** 将从 1 开始的页码换算为从 0 开始的记录偏移，模拟加载该页。 */
function fetchPage(page: number, pageSize: number) {
    request.value = `offset=${(page - 1) * pageSize}&limit=${pageSize}`;
    loading.value = true;
    timer = setTimeout(() => {
        loading.value = false;
    }, 900);
}

/** 切页时撤销未完成的分页提示，返回后允许再次翻页。 */
function stop() {
    clearTimeout(timer);
    loading.value = false;
}
onBeforeUnmount(stop);
onDeactivated(stop);
</script>

<template>
    <a-pagination
        :total="58"
        :default-page-size="5"
        responsive
        show-less-items
        show-size-changer
        :page-size-options="['5', '10']"
        :disabled="loading"
        @change="fetchPage"
    />
    <output>
        <template v-if="loading">{{ locale === 'en' ? 'Loading:' : '请求中：' }}</template>
        <template v-else>{{ locale === 'en' ? 'Last request:' : '最近请求：' }}</template>
        <code>{{ request }}</code>
    </output>
</template>
