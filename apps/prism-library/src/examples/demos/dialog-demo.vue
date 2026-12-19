<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiDialog, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isDialogOpen = ref(false);
const projectName = ref('Prism Web');
const draftName = ref('');

function saveProjectName() {
    projectName.value = draftName.value.trim();
    isDialogOpen.value = false;
}
</script>

<template>
    <sys-ui-button variant="primary" @click="isDialogOpen = true">
        {{ locale === 'en' ? 'Rename project' : '重命名项目' }}
    </sys-ui-button>
    <output>{{ projectName }}</output>
    <sys-ui-dialog
        v-model:open="isDialogOpen"
        :title="locale === 'en' ? 'Rename project' : '重命名项目'"
        @open="draftName = projectName"
    >
        <sys-ui-input v-model="draftName" :aria-label="locale === 'en' ? 'Project name' : '项目名称'" autofocus />
        <template #footer="{ close }">
            <sys-ui-button @click="close()">{{ locale === 'en' ? 'Cancel' : '取消' }}</sys-ui-button>
            <sys-ui-button variant="primary" :disabled="!draftName.trim()" @click="saveProjectName">
                {{ locale === 'en' ? 'Save' : '保存' }}
            </sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>
