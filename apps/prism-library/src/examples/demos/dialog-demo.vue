<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Input as AInput, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const isDialogOpen = useOverlayOpen();
const projectName = ref('Prism Web');
const draftName = ref('');

/** 去除草稿首尾空白，保存项目名称并关闭对话框。 */
function saveProjectName() {
    projectName.value = draftName.value.trim();
    isDialogOpen.value = false;
}
</script>

<template>
    <a-button
        type="primary"
        @click="
            draftName = projectName;
            isDialogOpen = true;
        "
    >
        {{ locale === 'en' ? 'Rename project' : '重命名项目' }}
    </a-button>
    <output>{{ projectName }}</output>
    <a-modal v-model:open="isDialogOpen" :title="locale === 'en' ? 'Rename project' : '重命名项目'">
        <a-input v-model:value="draftName" :aria-label="locale === 'en' ? 'Project name' : '项目名称'" autofocus />
        <template #footer>
            <a-button @click="isDialogOpen = false">{{ locale === 'en' ? 'Cancel' : '取消' }}</a-button>
            <a-button type="primary" :disabled="!draftName.trim()" @click="saveProjectName">
                {{ locale === 'en' ? 'Save' : '保存' }}
            </a-button>
        </template>
    </a-modal>
</template>
