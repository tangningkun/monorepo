<script setup lang="ts">
import { computed, ref } from 'vue';
import { Select as ASelect } from 'ant-design-vue';
import { mockDelay, priorities } from '@prism/mock';
import { filterOptions } from '@prism/utils';
import { useI18n, useOptionLabel, useRemoteOptions } from '@prism/ui';

const { locale } = useI18n();
const label = useOptionLabel();
const local = ref<number>();
const remote = ref<number>();
const localOptions = computed(() => priorities.map((item) => ({ ...item, label: label(item) })));
const { options, loading, search } = useRemoteOptions({
    /** 模拟按双语标签和编号检索；服务端已筛选，控件不再过滤。 */
    async load({ keyword }, signal) {
        await mockDelay(300, signal);
        return { items: filterOptions(priorities, keyword), hasMore: false };
    },
});
const matches = computed(() =>
    options.value.map((item) => ({ value: item.value, disabled: item.disabled, label: label(item) })),
);
</script>

<template>
    <div class="grid w-full min-w-0 gap-3 sm:grid-cols-2">
        <label class="grid min-w-0 gap-1"
            >{{ locale === 'en' ? 'Local label' : '本地标签' }}
            <a-select
                v-model:value="local"
                show-search
                allow-clear
                :options="localOptions"
                option-filter-prop="label"
            />
        </label>
        <label class="grid min-w-0 gap-1"
            >{{ locale === 'en' ? 'Remote priority' : '远程优先级' }}
            <a-select
                v-model:value="remote"
                show-search
                allow-clear
                :options="matches"
                :loading="loading"
                :filter-option="false"
                @search="search"
                @change="search('')"
            />
        </label>
    </div>
    <output>{{ locale === 'en' ? 'Matches' : '匹配数' }} · {{ matches.length }}</output>
</template>
