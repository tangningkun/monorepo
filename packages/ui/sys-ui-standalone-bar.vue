<script setup lang="ts">
import { watchEffect } from 'vue';
import SysUiBrandMark from './sys-ui-brand-mark.vue';
import SysUiThemeControls from './sys-ui-theme-controls.vue';

const props = defineProps<{ pageTitle?: string }>();

// 嵌入模式不挂载独立工具栏，文档标题始终由宿主控制。
function syncDocumentTitle() {
    if (props.pageTitle) {
        document.title = `${props.pageTitle} · Prism Web`;
    }
}
watchEffect(syncDocumentTitle);
</script>

<template>
    <header class="m-standalone-bar">
        <sys-ui-brand-mark />
        <sys-ui-theme-controls />
    </header>
</template>
