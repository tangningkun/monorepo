<script setup lang="ts">
import { ref, computed } from 'vue';
import { Select as ASelect, Tag as ATag } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const members = [
    { value: 'lin', label: '林溪', labelEn: 'Lin' },
    { value: 'chen', label: '陈雨', labelEn: 'Chen' },
    { value: 'zhou', label: '周宁', labelEn: 'Zhou', disabled: true },
];
const reviewer = ref<string>('lin');
const options = computed(() =>
    members.map((option) => ({
        ...option,
        label: locale.value === 'en' ? option.labelEn : option.label,
        keywords: [option.label, option.labelEn, option.value].join(' '),
    })),
);
</script>

<template>
    <a-select
        v-model:value="reviewer"
        class="w-full"
        :options="options"
        option-filter-prop="keywords"
        show-search
        :aria-label="locale === 'en' ? 'Reviewer' : '审核人'"
        @input-key-down="($event.isComposing || $event.keyCode === 229) && $event.stopPropagation()"
    >
        <template #option="{ disabled, label, value }">
            <span aria-hidden="true">👤</span>
            <span>{{ label }}</span>
            <a-tag v-if="disabled" color="warning">{{ locale === 'en' ? 'Away' : '休假中' }}</a-tag>
            <a-tag v-else-if="value === reviewer" color="success">{{ locale === 'en' ? 'Assigned' : '已分配' }}</a-tag>
        </template>
    </a-select>
    <output>{{ locale === 'en' ? 'Reviewer:' : '审核人：' }} @{{ reviewer }}</output>
</template>
