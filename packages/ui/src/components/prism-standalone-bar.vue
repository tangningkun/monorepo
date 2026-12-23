<script setup lang="ts">
import { watchEffect } from 'vue';
import PrismBrandMark from './prism-brand-mark.vue';
import PrismThemeControls from '../theme/prism-theme-controls.vue';

const props = defineProps<{ pageTitle?: string }>();

/** 仅在独立运行时根据当前页同步文档标题；嵌入时由宿主管理。 */
function syncDocumentTitle() {
    if (props.pageTitle) {
        document.title = `${props.pageTitle} · Prism Web`;
    }
}
watchEffect(syncDocumentTitle);
</script>

<template>
    <header class="m-standalone-bar">
        <prism-brand-mark />
        <prism-theme-controls />
    </header>
</template>
