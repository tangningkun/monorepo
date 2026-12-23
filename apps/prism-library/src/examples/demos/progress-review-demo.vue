<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { Progress as AProgress, Radio as ARadio, RadioGroup as ARadioGroup } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 返回当前语言的单据复核结论和汇总字段。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const groupId = useId();
const documents = ref<{ id: string; result: 'pending' | 'approved' | 'returned' }[]>([
    { id: 'PO-21', result: 'approved' },
    { id: 'PO-22', result: 'returned' },
    { id: 'PO-23', result: 'pending' },
]);
const reviewedCount = computed(() => documents.value.filter(({ result }) => result !== 'pending').length);
const approvedCount = computed(() => documents.value.filter(({ result }) => result === 'approved').length);
const percent = computed(() => Math.round((reviewedCount.value / documents.value.length) * 100));
const success = computed(() => ({
    percent: Math.round((approvedCount.value / documents.value.length) * 100),
    strokeColor: 'var(--m-teal)',
}));
</script>

<template>
    <div class="flex w-full flex-wrap items-center gap-5 wrap-anywhere">
        <div class="grid justify-items-center gap-2">
            <a-progress
                type="circle"
                class="motion-reduce:[&_path]:transition-none!"
                stroke-color="var(--m-orange)"
                :percent="percent"
                :success="success"
                :aria-label="getLabel('单据复核进度', 'Document review progress')"
                :aria-valuenow="percent"
            >
                <template #format>{{ reviewedCount }} / {{ documents.length }}</template>
            </a-progress>
            <output class="flex flex-wrap gap-2 tabular-nums">
                <span
                    ><span class="text-(--m-teal)" aria-hidden="true">●</span> {{ getLabel('通过', 'Approved') }}
                    {{ approvedCount }}</span
                >
                <span
                    ><span class="text-(--m-orange)" aria-hidden="true">●</span> {{ getLabel('退回', 'Returned') }}
                    {{ reviewedCount - approvedCount }}</span
                >
            </output>
        </div>
        <div class="grid min-w-0 flex-[1_1_20rem] gap-3">
            <div v-for="item in documents" :key="item.id" class="flex flex-wrap items-center gap-2">
                <strong>{{ item.id }}</strong>
                <a-radio-group
                    v-model:value="item.result"
                    class="flex! flex-wrap gap-y-2"
                    role="radiogroup"
                    :name="`${groupId}-${item.id}`"
                    :aria-label="item.id"
                >
                    <a-radio value="pending">{{ getLabel('待审', 'Pending') }}</a-radio>
                    <a-radio value="approved">{{ getLabel('通过', 'Approve') }}</a-radio>
                    <a-radio value="returned">{{ getLabel('退回', 'Return') }}</a-radio>
                </a-radio-group>
            </div>
        </div>
    </div>
</template>
