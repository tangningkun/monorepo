<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Button as AButton, Tree as ATree, type TreeProps } from 'ant-design-vue';
import { useI18n, useTreeState, type OptionKey, type TreeStateOptions } from '@prism/ui';

const { locale } = useI18n();
const state = reactive<TreeStateOptions>({
    options: [
        {
            value: 'overview',
            label: '项目概览',
            labelEn: 'Project overview',
            children: [
                { value: 'tasks', label: '任务列表', labelEn: 'Tasks' },
                { value: 'reports', label: '统计报表', labelEn: 'Reports' },
            ],
        },
    ],
    checkedPaths: [['overview', 'tasks']],
});
const { treeData, checkedKeys, toggle } = useTreeState(state);
const proposal = ref<{ paths: OptionKey[][]; label: string; labelEn: string; checked: boolean }>();

/** 暂存单个快捷入口变更；用户确认前，树仍显示上一次确认的勾选。 */
const handleCheck: TreeProps['onCheck'] = (_, { node, checked }) => {
    proposal.value = { paths: toggle(node.key), label: node.label, labelEn: node.labelEn, checked };
};
/** 接受待确认的整组路径；放弃时则不调用此方法。 */
function applyChange() {
    if (proposal.value) {
        state.checkedPaths = proposal.value.paths;
        proposal.value = undefined;
    }
}
</script>

<template>
    <a-tree
        class="w-full focus-within:outline-2 focus-within:outline-(--m-primary)"
        :tree-data="treeData"
        :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
        :aria-label="locale === 'en' ? 'Home shortcuts' : '首页快捷入口'"
        :active-key="treeData[0].key"
        :checked-keys="checkedKeys"
        :selectable="false"
        checkable
        check-strictly
        default-expand-all
        @check="handleCheck"
    />
    <output aria-live="polite">{{ locale === 'en' ? 'Pinned:' : '已固定：' }} {{ checkedKeys.checked.length }}</output>
    <div v-if="proposal" class="flex flex-wrap items-center gap-2">
        <span role="status">{{
            locale === 'en'
                ? `${proposal.checked ? 'Pin' : 'Unpin'} ${proposal.labelEn}?`
                : `${proposal.checked ? '固定' : '取消固定'}「${proposal.label}」？`
        }}</span>
        <a-button type="primary" @click="applyChange">{{ locale === 'en' ? 'Confirm' : '确认' }}</a-button>
        <a-button @click="proposal = undefined">{{ locale === 'en' ? 'Discard' : '放弃' }}</a-button>
    </div>
</template>
