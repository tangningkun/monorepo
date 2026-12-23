<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Select as ASelect } from 'ant-design-vue';
import { members, mockDelay } from '@prism/mock';
import { useI18n, useRemoteOptions, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const ids = ref<OptionKey[]>([0, '0']);
let fail = true;
const { options, selected, resolving, labelFailure, resolveSelected } = useRemoteOptions({
    selected: () => ids.value,
    load: async () => ({ items: members.slice(2), hasMore: false }),
    /** 模拟首次批量回显失败，业务值始终由页面持有。 */
    async resolve(keys, signal) {
        await mockDelay(200, signal);
        if (fail) {
            fail = false;
            throw new Error('offline');
        }
        return members.filter((item) => keys.includes(item.value));
    },
});
const values = computed(() => selected.value.map(({ value, label }) => ({ value, label })));
const choices = computed(() => options.value.map(({ value, label }) => ({ value, label })));
/** 从多选项取回原类型的键，清空时写入空数组。 */
function update(items: { value: OptionKey }[]) {
    ids.value = items.map((item) => item.value);
}
</script>

<template>
    <a-select
        class="w-full"
        mode="multiple"
        label-in-value
        allow-clear
        :show-search="false"
        :value="values"
        :options="choices"
        :loading="resolving"
        :aria-label="locale === 'en' ? 'Reviewers' : '审核人'"
        @update:value="update"
    />
    <output>{{ JSON.stringify(ids) }}</output>
    <template v-if="labelFailure">
        <span role="alert">{{ locale === 'en' ? 'Names unavailable; IDs kept.' : '姓名读取失败，已保留编号。' }}</span>
        <a-button @click="resolveSelected()">{{ locale === 'en' ? 'Retry names' : '重试回显' }}</a-button>
    </template>
</template>
