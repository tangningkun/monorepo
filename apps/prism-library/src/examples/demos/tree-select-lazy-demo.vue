<script setup lang="ts">
import { ref } from 'vue';
import { SysUiTreeSelect, useI18n, type LoadChildren, type Option, type OptionKey } from '@prism/ui';

const libraries: Option[] = [{ value: 'library', label: '资源库', labelEn: 'Asset library' }];
const { locale } = useI18n();
const asset = ref<OptionKey | null>(null);
const failures = ref(0);

const loadAssets: LoadChildren = async (_library, signal) => {
    await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 700);
        signal.addEventListener(
            'abort',
            () => {
                clearTimeout(timer);
                reject(signal.reason);
            },
            { once: true },
        );
    });
    if (!failures.value) {
        throw new Error('Offline');
    }
    return [
        { value: 'images', label: '图片', labelEn: 'Images', leaf: true },
        { value: 'fonts', label: '字体', labelEn: 'Fonts', leaf: true },
    ];
};
</script>

<template>
    <sys-ui-tree-select
        v-model="asset"
        :options="libraries"
        :load-children="loadAssets"
        :aria-label="locale === 'en' ? 'Asset collection' : '资源集合'"
        clearable
        @load-error="failures++"
    />
    <output>{{ locale === 'en' ? 'Failed requests:' : '请求失败次数：' }} {{ failures }}</output>
</template>
