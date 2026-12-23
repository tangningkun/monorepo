<script setup lang="ts">
import { ref } from 'vue';
import { Button as AButton, Checkbox as ACheckbox, Modal as AModal } from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
const open = useOverlayOpen();
const reviewing = ref(false);
const includeCharts = ref(true);
const report = ref('');

/** 从报表选项步骤重新开始，默认勾选包含图表。 */
function start() {
    reviewing.value = false;
    includeCharts.value = true;
    open.value = true;
}

/** 根据是否包含图表设置示例文件名并关闭对话框，不生成实际文件。 */
function finish() {
    report.value = includeCharts.value ? 'report-charts.pdf' : 'report.pdf';
    open.value = false;
}
</script>

<template>
    <a-button @click="start">{{ locale === 'en' ? 'Prepare report' : '准备报表' }}</a-button>
    <output v-if="report">{{ locale === 'en' ? 'Prepared:' : '已准备：' }} {{ report }}</output>
    <a-modal v-model:open="open" :mask-closable="false">
        <template #title>
            <span v-if="reviewing">2/2 · {{ locale === 'en' ? 'Review' : '核对内容' }}</span>
            <span v-else>1/2 · {{ locale === 'en' ? 'Report options' : '报表选项' }}</span>
        </template>
        <a-checkbox v-if="!reviewing" v-model:checked="includeCharts">{{
            locale === 'en' ? 'Include charts' : '包含图表'
        }}</a-checkbox>
        <div v-else role="status">
            <template v-if="includeCharts">{{
                locale === 'en' ? 'PDF with data and charts' : 'PDF 包含数据和图表'
            }}</template>
            <template v-else>{{ locale === 'en' ? 'PDF with data only' : 'PDF 仅包含数据' }}</template>
        </div>
        <template #footer>
            <template v-if="reviewing">
                <a-button @click="reviewing = false">{{ locale === 'en' ? 'Back' : '上一步' }}</a-button>
                <a-button type="primary" @click="finish">{{ locale === 'en' ? 'Finish' : '完成' }}</a-button>
            </template>
            <a-button v-else type="primary" @click="reviewing = true">{{
                locale === 'en' ? 'Next' : '下一步'
            }}</a-button>
        </template>
    </a-modal>
</template>
