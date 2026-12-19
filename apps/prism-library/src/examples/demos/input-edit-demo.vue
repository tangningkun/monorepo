<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue';
import { SysUiButton, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const field = useTemplateRef('field');
const editing = ref(false);
const title = ref('Prism Studio');

async function edit() {
    editing.value = true;
    await nextTick();
    field.value?.focus();
}
</script>

<template>
    <sys-ui-input
        ref="field"
        v-model="title"
        :readonly="!editing"
        :aria-label="locale === 'en' ? 'Workspace name' : '工作区名称'"
        :placeholder="locale === 'en' ? 'Workspace name' : '工作区名称'"
        @enter="editing = false"
    />
    <sys-ui-button v-if="editing" variant="primary" @click="editing = false">
        {{ locale === 'en' ? 'Done' : '完成' }}
    </sys-ui-button>
    <sys-ui-button v-else @click="edit">{{ locale === 'en' ? 'Edit name' : '编辑名称' }}</sys-ui-button>
</template>
