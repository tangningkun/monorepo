<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const open = useOverlayOpen();
const filters = ref(3);
const canceled = ref(false);

/** 隐藏上次取消提示并打开确认框，确认前保留当前筛选。 */
function requestClear() {
    canceled.value = false;
    open.value = true;
}
</script>

<template>
    <a-button v-if="filters" @click="requestClear">{{ locale === 'en' ? 'Clear filters' : '清空筛选' }}</a-button>
    <a-button v-else @click="filters = 3">{{ locale === 'en' ? 'Restore filters' : '恢复筛选' }}</a-button>
    <output>
        <template v-if="canceled">{{ locale === 'en' ? 'Kept current filters.' : '已保留当前筛选。' }}</template>
        {{ locale === 'en' ? 'Active filters:' : '生效条件：' }} {{ filters }}
    </output>
    <a-modal
        v-model:open="open"
        :title="locale === 'en' ? 'Clear all filters?' : '清空全部筛选？'"
        :ok-text="locale === 'en' ? 'Clear all' : '全部清空'"
        :cancel-text="locale === 'en' ? 'Keep filters' : '保留筛选'"
        @cancel="canceled = true"
        @ok="
            filters = 0;
            open = false;
        "
    >
        <strong>{{ locale === 'en' ? 'Owner · Date · Status' : '负责人 · 日期 · 状态' }}</strong>
        <div>{{ locale === 'en' ? 'All tasks will be visible again.' : '清空后将重新显示全部任务。' }}</div>
    </a-modal>
</template>
