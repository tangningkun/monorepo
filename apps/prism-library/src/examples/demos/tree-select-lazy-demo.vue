<script setup lang="ts">
import { ref, computed, onBeforeUnmount } from 'vue';
import { TreeSelect as ATreeSelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();

const asset = ref<string>();
const failures = ref(0);
const expanded = ref<string[]>([]);
const loaded = ref(false);
const libraries = computed(() => [
    {
        value: 'library',
        title: locale.value === 'en' ? 'Asset library' : '资源库',
        isLeaf: false,
        children: loaded.value
            ? [
                  { value: 'images', title: locale.value === 'en' ? 'Images' : '图片', isLeaf: true },
                  { value: 'fonts', title: locale.value === 'en' ? 'Fonts' : '字体', isLeaf: true },
              ]
            : undefined,
    },
]);
let cancel: (() => void) | undefined;
/** 首次展开模拟失败并收起节点，重试才填充子项；取消时也会结束加载 Promise。 */
function loadAssets() {
    return new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
            cancel = undefined;
            if (!failures.value) {
                failures.value++;
                expanded.value = [];
            } else {
                loaded.value = true;
            }
            resolve();
        }, 700);
        cancel = () => {
            clearTimeout(timer);
            cancel = undefined;
            resolve();
        };
    });
}
/** 收起树或卸载时停止在途加载，避免旧数据重新展开分支。 */
function collapse() {
    expanded.value = [];
    cancel?.();
}
onBeforeUnmount(collapse);
</script>

<template>
    <a-tree-select
        v-model:value="asset"
        v-model:tree-expanded-keys="expanded"
        class="w-full"
        :tree-data="libraries"
        :load-data="loadAssets"
        :tree-loaded-keys="loaded ? ['library'] : []"
        :aria-label="locale === 'en' ? 'Asset collection' : '资源集合'"
        allow-clear
        @tree-expand="(keys) => !keys.length && collapse()"
        @dropdown-visible-change="(open) => !open && collapse()"
    />
    <output v-if="failures && !loaded" role="alert">{{
        locale === 'en' ? 'Expand again to retry.' : '重新展开以重试。'
    }}</output>
    <output>{{ locale === 'en' ? 'Failed requests:' : '请求失败次数：' }} {{ failures }}</output>
</template>
