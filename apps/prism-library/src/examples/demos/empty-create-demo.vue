<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiEmpty, SysUiIcon, SysUiInput, useI18n } from '@prism/ui';

const { locale } = useI18n();
const draft = ref('');
const listName = ref('');

function createList() {
    listName.value = draft.value.trim();
    draft.value = '';
}
</script>

<template>
    <sys-ui-empty v-if="!listName">
        <template #image><sys-ui-icon name="tasks" size="xxl" /></template>
        <strong>{{ locale === 'en' ? 'Create your first list' : '创建第一个清单' }}</strong>
        <template #actions>
            <sys-ui-input
                v-model="draft"
                :max-length="32"
                :aria-label="locale === 'en' ? 'List name' : '清单名称'"
                :placeholder="locale === 'en' ? 'List name' : '清单名称'"
                @enter.prevent="createList"
            />
            <sys-ui-button variant="primary" :disabled="!draft.trim()" @click="createList">
                {{ locale === 'en' ? 'Create' : '创建' }}
            </sys-ui-button>
        </template>
    </sys-ui-empty>
    <template v-else>
        <output>{{ locale === 'en' ? 'List:' : '清单：' }} {{ listName }}</output>
        <sys-ui-button @click="listName = ''">{{ locale === 'en' ? 'Remove list' : '移除清单' }}</sys-ui-button>
    </template>
</template>

<style scoped lang="scss">
.sys-ui-field {
    width: min(100%, 18em);
}
</style>
