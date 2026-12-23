<script setup lang="ts">
import { computed, ref } from 'vue';
import { Select as ASelect, Switch as ASwitch } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { useI18n, useOptionLabel, useRemoteOptions } from '@prism/ui';

const { locale } = useI18n();
const label = useOptionLabel();
const west = ref(false);
const room = ref<number>();
const { options, loading } = useRemoteOptions({
    source: () => west.value,
    /** 切换园区时取消旧请求，即使两地有相同的会议室编号也不复用旧标签。 */
    async load(_, signal) {
        const isWest = west.value;
        await mockDelay(isWest ? 180 : 750, signal);
        return {
            items: [1, 2, 3].map((value) => ({
                value,
                label: `${isWest ? '西区' : '东区'} ${value}`,
                labelEn: `${isWest ? 'West' : 'East'} ${value}`,
            })),
            hasMore: false,
        };
    },
});
const choices = computed(() => options.value.map((item) => ({ value: item.value, label: label(item) })));
</script>

<template>
    <label class="inline-flex items-center gap-2"
        ><a-switch v-model:checked="west" @change="room = undefined" />{{
            locale === 'en' ? 'West campus' : '西区园区'
        }}</label
    >
    <a-select
        v-model:value="room"
        class="w-full"
        :options="choices"
        :loading="loading"
        :disabled="loading"
        :aria-label="locale === 'en' ? 'Meeting room' : '会议室'"
    />
    <output>{{ choices.map((item) => item.label).join(' · ') || '…' }}</output>
</template>
