<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Tree as ATree, type TreeProps } from 'ant-design-vue';
import { mockDelay } from '@prism/mock';
import { useI18n, useTreeState, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const expandedKeys = ref<OptionKey[]>([]);
const requests = ref(0);
let shouldFail = true;
const { treeData, loadedKeys, loadingKeys, failedKeys, load, cancel } = useTreeState({
    options: [{ value: 'tour', label: '巡展相册', labelEn: 'Tour album' }],
    /** 只让首次完成的请求失败；取消时终止计时，不占用这次失败。 */
    async loadChildren(_, signal) {
        requests.value++;
        await mockDelay(1200, signal);
        if (shouldFail) {
            shouldFail = false;
            throw new Error('Album unavailable');
        }
        return [
            { value: 'opening', label: '开幕式', labelEn: 'Opening', leaf: true },
            { value: 'workshop', label: '工作坊', labelEn: 'Workshop', leaf: true },
        ];
    },
});

/** 受控加载只认已缓存的键；失败或取消时先收起，避免空分支自动发起下一次请求。 */
const handleLoad: TreeProps['loadData'] = async ({ key }) => {
    await load(key);
    if (!loadedKeys.value.includes(String(key))) {
        expandedKeys.value = expandedKeys.value.filter((id) => id !== key);
    }
};
/** 收起时按分支取消请求，保留已经完成的缓存。 */
const handleExpand: TreeProps['onExpand'] = (keys, { expanded, node }) => {
    expandedKeys.value = keys;
    if (!expanded) {
        cancel(node.key);
    }
};
</script>

<template>
    <a-tree
        class="w-full focus-within:outline-2 focus-within:outline-(--m-primary)"
        :aria-label="locale === 'en' ? 'Albums' : '相册列表'"
        :tree-data="treeData"
        :field-names="{ title: locale === 'en' ? 'labelEn' : 'label' }"
        :active-key="treeData[0].key"
        :load-data="handleLoad"
        :loaded-keys="loadedKeys"
        :expanded-keys="expandedKeys"
        :motion="null"
        @expand="handleExpand"
    />
    <template v-if="loadingKeys.length">
        <span role="status">{{ locale === 'en' ? 'Loading album…' : '正在加载相册…' }}</span>
        <a-button @click="cancel(loadingKeys[0])">{{ locale === 'en' ? 'Cancel load' : '取消加载' }}</a-button>
    </template>
    <template v-else-if="failedKeys.length">
        <span role="alert">{{ locale === 'en' ? 'Album failed to load.' : '相册加载失败。' }}</span>
        <a-button @click="expandedKeys = [failedKeys[0]]">{{ locale === 'en' ? 'Retry load' : '重试加载' }}</a-button>
    </template>
    <output>{{ locale === 'en' ? 'Requests:' : '请求次数：' }} {{ requests }}</output>
</template>
