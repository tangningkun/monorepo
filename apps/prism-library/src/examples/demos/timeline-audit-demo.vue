<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    Checkbox as ACheckbox,
    Input as AInput,
    Timeline as ATimeline,
    TimelineItem as ATimelineItem,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 根据当前语言选择变更记录和筛选提示。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const CHANGES = [
    { at: '09:15', operator: 'Maya', title: '新建草稿', titleEn: 'Created draft' },
    { at: '10:30', operator: 'Sam', title: '修改截止日', titleEn: 'Changed due date' },
    { at: '15:45', operator: 'Maya', title: '提交审核', titleEn: 'Sent for review' },
];
const query = ref('');
const isReversed = ref(false);
const matches = computed(() =>
    CHANGES.filter(({ operator }) => operator.toLowerCase().includes(query.value.trim().toLowerCase())),
);
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-5 wrap-anywhere">
        <div class="flex flex-wrap items-center gap-3">
            <a-input
                v-model:value="query"
                class="min-w-0 flex-[0_1_16rem]"
                type="search"
                allow-clear
                :aria-label="getLabel('搜索操作人', 'Search by operator')"
                :placeholder="getLabel('搜索操作人', 'Search by operator')"
            />
            <a-checkbox v-model:checked="isReversed">{{ getLabel('最新在前', 'Newest first') }}</a-checkbox>
            <output>{{
                matches.length
                    ? getLabel(`共 ${matches.length} 条`, `${matches.length} of ${CHANGES.length} changes`)
                    : getLabel('没有匹配记录', 'No matching changes')
            }}</output>
        </div>
        <a-timeline v-if="matches.length" class="me-3!" :reverse="isReversed" mode="left">
            <a-timeline-item v-for="change in matches" :key="change.at">
                <template #label
                    ><time>{{ change.at }}</time></template
                >
                <strong>{{ change.operator }}</strong> · {{ getLabel(change.title, change.titleEn) }}
            </a-timeline-item>
        </a-timeline>
    </div>
</template>
