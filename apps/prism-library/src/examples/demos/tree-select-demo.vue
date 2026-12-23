<script setup lang="ts">
import { ref, computed } from 'vue';
import { TreeSelect as ATreeSelect } from 'ant-design-vue';
import { buildTree, type TreeNode } from '@prism/utils';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const TEAMS = [
    { id: 'dev', parentId: null, title: '研发部', titleEn: 'Engineering' },
    { id: 'web', parentId: 'dev', title: '前端组', titleEn: 'Web' },
    { id: 'api', parentId: 'dev', title: '后端组', titleEn: 'Backend' },
    { id: 'ops', parentId: null, title: '运营部', titleEn: 'Operations' },
];
const roots = buildTree(
    TEAMS,
    (team) => team.id,
    (team) => team.parentId,
);
interface TeamOption {
    value: string;
    title: string;
    children?: TeamOption[];
}

/** 只在视图层生成 Ant 所需的标题和键，切换语言时复用同一棵组织树。 */
function toTeamOption({ data, children }: TreeNode<(typeof TEAMS)[number]>): TeamOption {
    return {
        value: data.id,
        title: locale.value === 'en' ? data.titleEn : data.title,
        children: children.length ? children.map(toTeamOption) : undefined,
    };
}
const teamOptions = computed(() => roots.map(toTeamOption));
const teamIds = ref<string[]>(['web']);
</script>

<template>
    <a-tree-select
        v-model:value="teamIds"
        class="w-full"
        :aria-label="locale === 'en' ? 'Teams' : '参与团队'"
        :tree-data="teamOptions"
        tree-checkable
        :show-checked-strategy="ATreeSelect.SHOW_ALL"
        multiple
        allow-clear
    />
    <output>{{ locale === 'en' ? 'Team IDs:' : '团队键值：' }} {{ JSON.stringify(teamIds) }}</output>
</template>
