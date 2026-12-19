<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiConfirmDialog, SysUiIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const open = ref(false);
const filters = ref(3);
const canceled = ref(false);

function requestClear() {
    canceled.value = false;
    open.value = true;
}
</script>

<template>
    <sys-ui-button v-if="filters" @click="requestClear">{{
        locale === 'en' ? 'Clear filters' : '清空筛选'
    }}</sys-ui-button>
    <sys-ui-button v-else @click="filters = 3">{{ locale === 'en' ? 'Restore filters' : '恢复筛选' }}</sys-ui-button>
    <output>
        <template v-if="canceled">{{ locale === 'en' ? 'Kept current filters.' : '已保留当前筛选。' }}</template>
        {{ locale === 'en' ? 'Active filters:' : '生效条件：' }} {{ filters }}
    </output>
    <sys-ui-confirm-dialog
        v-model:open="open"
        :title="locale === 'en' ? 'Clear all filters?' : '清空全部筛选？'"
        :confirm-text="locale === 'en' ? 'Clear all' : '全部清空'"
        :cancel-text="locale === 'en' ? 'Keep filters' : '保留筛选'"
        @cancel="canceled = true"
        @confirm="filters = 0"
    >
        <template #icon><sys-ui-icon name="search" size="lg" /></template>
        <strong>{{ locale === 'en' ? 'Owner · Date · Status' : '负责人 · 日期 · 状态' }}</strong>
        <div>{{ locale === 'en' ? 'All tasks will be visible again.' : '清空后将重新显示全部任务。' }}</div>
    </sys-ui-confirm-dialog>
</template>
