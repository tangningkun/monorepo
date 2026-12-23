<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Select as ASelect, Switch as ASwitch } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { useI18n, useOptionLabel, useRemoteOptions } from '@prism/ui';

const { locale } = useI18n();
const label = useOptionLabel();
const selected = ref<number>();
const fail = ref(false);
const records = Array.from({ length: 11 }, (_, value) => ({
    value,
    label: `仓库 ${value}`,
    labelEn: `Warehouse ${value}`,
}));
const { options, loading, hasMore, nextPage, failure, retry } = useRemoteOptions({
    pageSize: 4,
    /** 追加时可模拟一次失败，重试不会丢失已有选项和已选编号。 */
    async load({ skip, pageSize }, signal) {
        await mockDelay(320, signal);
        if (skip && fail.value) {
            fail.value = false;
            throw new Error('offline');
        }
        return { items: records.slice(skip, skip + pageSize), hasMore: skip + pageSize < records.length };
    },
});
const choices = computed(() => options.value.map((item) => ({ value: item.value, label: label(item) })));
</script>

<template>
    <a-select
        v-model:value="selected"
        class="w-full"
        allow-clear
        :options="choices"
        :loading="loading"
        :aria-label="locale === 'en' ? 'Warehouse' : '仓库'"
    />
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="fail" :disabled="loading || !hasMore" />{{
            locale === 'en' ? 'Fail next page' : '下一页失败'
        }}</label
    >
    <span v-if="failure" role="alert"
        >{{ locale === 'en' ? 'Failed to load page' : '加载失败，页码' }} {{ failure.page }}</span
    >
    <a-button v-if="failure" @click="retry()">{{ locale === 'en' ? 'Retry page' : '重试本页' }}</a-button>
    <a-button v-else :loading="loading" :disabled="!hasMore" @click="nextPage()">{{
        locale === 'en' ? 'Load more' : '加载更多'
    }}</a-button>
    <output>{{ locale === 'en' ? 'Loaded' : '已加载' }} · {{ choices.length }}</output>
</template>
