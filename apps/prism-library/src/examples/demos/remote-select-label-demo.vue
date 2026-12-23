<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Select as ASelect } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { filterOptions } from '@prism/utils';
import { useI18n, useRemoteOptions, useOptionLabel, type Option, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const label = useOptionLabel();
const id = ref<OptionKey | undefined>(9);
const teams = Array.from({ length: 10 }, (_, value) => ({ value, label: `小组 ${value}`, labelEn: `Team ${value}` }));
const { options, selected, loading, resolving, hasMore, nextPage, search } = useRemoteOptions({
    selected: () => id.value,
    pageSize: 3,
    /** 模拟从完整目录中分批检索小组。 */
    async load({ keyword, skip, pageSize }, signal) {
        await mockDelay(240, signal);
        const matches = filterOptions(teams, keyword);
        return { items: matches.slice(skip, skip + pageSize), hasMore: skip + pageSize < matches.length };
    },
    /** 独立按已有编号找回名称，不将结果混入候选列表。 */
    async resolve(keys, signal) {
        await mockDelay(150, signal);
        return teams.filter((team) => keys.includes(team.value));
    },
});
/** 将双语数据投影为 Ant labelInValue，不修改业务键。 */
const choice = (item: Option) => ({ value: item.value, label: label(item) });
const choices = computed(() => options.value.map(choice));
const current = computed(() => selected.value.map(choice)[0]);
/** 清空时接收 undefined，选择时只保留业务编号。 */
function update(item?: { value: OptionKey }) {
    id.value = item?.value;
}
</script>

<template>
    <a-select
        class="w-full"
        :value="current"
        label-in-value
        allow-clear
        show-search
        :filter-option="false"
        :options="choices"
        :loading="loading || resolving"
        :aria-label="locale === 'en' ? 'Team' : '小组'"
        @search="search"
        @update:value="update"
        @change="search('')"
    />
    <a-button v-if="hasMore" type="link" :disabled="loading" @click="nextPage()">{{
        locale === 'en' ? 'More teams' : '更多小组'
    }}</a-button>
    <output
        >{{ locale === 'en' ? 'Candidates' : '候选编号' }} ·
        {{ choices.map((item) => item.value).join(', ') || '—' }}</output
    >
</template>
