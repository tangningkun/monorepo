<script setup lang="ts">
import { reactive } from 'vue';
import { Button as AButton, Tree as ATree, type TreeProps } from 'ant-design-vue';
import { useI18n, useTreeState, type TreeStateOptions } from '@prism/ui';

const { locale } = useI18n();
const state = reactive<TreeStateOptions>({
    options: [
        {
            value: 'engineering',
            label: '研发中心',
            labelEn: 'Engineering',
            children: [
                { value: 'app', label: '应用组', labelEn: 'Apps' },
                { value: 'data', label: '数据组', labelEn: 'Data' },
                { value: 'legacy', label: '归档组（停用）', labelEn: 'Archive (inactive)', disabled: true },
            ],
        },
    ],
    checkedPaths: [['engineering', 'app']],
    linked: true,
});
const { treeData, checkedKeys, toggle } = useTreeState(state);
/** 只用触发节点生成新路径，父级半选由可用子项推导，不重复应用控件的联动。 */
const handleCheck: TreeProps['onCheck'] = (_, { node }) => {
    state.checkedPaths = toggle(node.key);
};
</script>

<template>
    <a-tree
        class="w-full focus-within:outline-2 focus-within:outline-(--m-primary)"
        :tree-data="treeData"
        :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
        :aria-label="locale === 'en' ? 'Participating teams' : '参与团队'"
        :active-key="treeData[0].key"
        :checked-keys="checkedKeys"
        :selectable="false"
        checkable
        check-strictly
        default-expand-all
        @check="handleCheck"
    />
    <a-button @click="state.checkedPaths = [['engineering', 'app']]">{{ locale === 'en' ? 'Reset' : '重置' }}</a-button>
    <output aria-live="polite">
        {{ locale === 'en' ? 'Checked:' : '勾选：' }} {{ checkedKeys.checked.length }} ·
        {{ locale === 'en' ? 'Partial:' : '半选：' }} {{ checkedKeys.halfChecked.length }}
    </output>
</template>
