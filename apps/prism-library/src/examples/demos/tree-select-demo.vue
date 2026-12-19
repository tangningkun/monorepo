<script setup lang="ts">
import { ref } from 'vue';
import { SysUiTreeSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const TEAMS: Option[] = [
    {
        value: 'dev',
        label: '研发部',
        labelEn: 'Engineering',
        children: [
            { value: 'web', label: '前端组', labelEn: 'Web' },
            { value: 'api', label: '后端组', labelEn: 'Backend' },
        ],
    },
    { value: 'ops', label: '运营部', labelEn: 'Operations' },
];
const { locale } = useI18n();
const teamIds = ref<OptionKey[]>(['web']);
</script>

<template>
    <sys-ui-tree-select
        v-model="teamIds"
        :aria-label="locale === 'en' ? 'Teams' : '参与团队'"
        :options="TEAMS"
        :check-strictly="false"
        multiple
        clearable
    />
    <output>{{ locale === 'en' ? 'Team IDs:' : '团队键值：' }} {{ JSON.stringify(teamIds) }}</output>
</template>
