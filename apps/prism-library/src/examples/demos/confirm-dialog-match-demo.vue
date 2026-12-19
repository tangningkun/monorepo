<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiConfirmDialog, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const project = 'Prism';
const open = ref(false);
const typedName = ref('');
const archived = ref(false);

function checkName() {
    if (typedName.value.trim() !== project) {
        throw new Error(locale.value === 'en' ? 'Project name does not match.' : '项目名称不匹配。');
    }
}

function requestArchive() {
    typedName.value = '';
    open.value = true;
}
</script>

<template>
    <sys-ui-button v-if="archived" @click="archived = false">{{
        locale === 'en' ? 'Restore project' : '还原项目'
    }}</sys-ui-button>
    <sys-ui-button v-else @click="requestArchive">{{ locale === 'en' ? 'Archive project' : '归档项目' }}</sys-ui-button>
    <output
        >{{ project }} ·
        {{ archived ? (locale === 'en' ? 'Archived' : '已归档') : locale === 'en' ? 'Active' : '进行中' }}</output
    >
    <sys-ui-confirm-dialog
        v-model:open="open"
        :title="locale === 'en' ? 'Archive this project?' : '归档此项目？'"
        :confirm-text="locale === 'en' ? 'Archive' : '归档'"
        :confirm-action="checkName"
        @confirm="archived = true"
    >
        <p>
            {{ locale === 'en' ? 'Type the project name to continue:' : '请输入项目名称以继续：' }}
            <strong>{{ project }}</strong>
        </p>
        <sys-ui-input v-model="typedName" :aria-label="locale === 'en' ? 'Project name' : '项目名称'" />
    </sys-ui-confirm-dialog>
</template>
