<script setup lang="ts">
import { computed, ref } from 'vue';
import { Select as ASelect, Switch as ASwitch } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { useI18n, useOptionLabel, useRemoteOptions } from '@prism/ui';

const { locale } = useI18n();
const getOptionLabel = useOptionLabel();
const ROOMS = [
    { value: 'a', label: '一号会议室', labelEn: 'Room A' },
    { value: 'b', label: '二号会议室', labelEn: 'Room B' },
    { value: 'c', label: '三号会议室', labelEn: 'Room C' },
];
const isAfternoon = ref(false);
const room = ref<string>();
let isInitialLoad = true;
const { options: available, loading: isLoading } = useRemoteOptions({
    source: () => isAfternoon.value,
    /** 首次直接返回上午样本；切换或恢复时按发起时的时段查询，取消信号同时释放模拟计时器。 */
    async load(_, signal) {
        const items = isAfternoon.value ? ROOMS.slice(1) : ROOMS.slice(0, 2);
        if (isInitialLoad) {
            isInitialLoad = false;
        } else {
            await mockDelay(1200, signal);
        }
        return { items, hasMore: false };
    },
});
const loadingText = computed(() => (locale.value === 'en' ? 'Checking availability…' : '查询空闲会议室…'));
const options = computed(() =>
    available.value.map((option) => ({
        value: option.value,
        label: getOptionLabel(option),
        keywords: [option.label, option.labelEn, option.value].join(' '),
    })),
);
</script>

<template>
    <label class="inline-flex items-center gap-2">
        <a-switch v-model:checked="isAfternoon" @change="room = undefined" />
        {{ locale === 'en' ? 'Afternoon' : '下午场' }}
    </label>
    <a-select
        v-model:value="room"
        class="w-full"
        :loading="isLoading"
        :options="options"
        option-filter-prop="keywords"
        show-search
        :aria-label="locale === 'en' ? 'Available rooms' : '空闲会议室'"
        :placeholder="locale === 'en' ? 'Choose a room' : '选择会议室'"
        @input-key-down="($event.isComposing || $event.keyCode === 229) && $event.stopPropagation()"
    >
        <template #notFoundContent>
            <template v-if="isLoading">{{ loadingText }}</template>
            <template v-else>{{
                locale === 'en' ? 'No matching rooms. Try another name.' : '没有匹配的会议室，请换个名称。'
            }}</template>
        </template>
    </a-select>
    <output>{{ isLoading ? loadingText : isAfternoon ? '14:00–15:00' : '09:00–10:00' }}</output>
</template>
