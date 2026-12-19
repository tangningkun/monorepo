<script setup lang="ts">
import { onUnmounted, reactive } from 'vue';
import { useMicro, type PageCatalog } from './index';

const props = defineProps<{
    catalog: PageCatalog;
    viewProps?: (page: PageCatalog['pages'][number]) => Record<string, unknown> | undefined;
}>();
const { host, basePath } = useMicro();
const pageRevisions = reactive(new Map<string, number>());

// 每页独立的 KeepAlive 边界使关闭、重载只销毁目标页，其他标签的输入状态仍保留。
const unsubscribePageInvalidation = host?.onInvalidate?.((path) => {
    const page = props.catalog.pages.find((item) => path === `${basePath}/${item.path}`);
    if (page) {
        pageRevisions.set(page.id, (pageRevisions.get(page.id) ?? 0) + 1);
    }
});
onUnmounted(() => unsubscribePageInvalidation?.());
</script>

<template>
    <router-view v-slot="{ Component, route }">
        <keep-alive v-for="page in catalog.pages" :key="`${page.id}:${pageRevisions.get(page.id) ?? 0}`">
            <component :is="Component" v-if="route.name === page.id" v-bind="props.viewProps?.(page)" />
        </keep-alive>
    </router-view>
</template>
