<script setup lang="ts">
import { ref } from 'vue';
import { SysUiButton, SysUiCheckbox, SysUiDialog, useI18n } from '@prism/ui';

const { locale } = useI18n();
const open = ref(false);
const reviewing = ref(false);
const includeCharts = ref(true);
const report = ref('');

function start() {
    reviewing.value = false;
    includeCharts.value = true;
    open.value = true;
}

function finish() {
    report.value = includeCharts.value ? 'report-charts.pdf' : 'report.pdf';
    open.value = false;
}
</script>

<template>
    <sys-ui-button @click="start">{{ locale === 'en' ? 'Prepare report' : '准备报表' }}</sys-ui-button>
    <output v-if="report">{{ locale === 'en' ? 'Prepared:' : '已准备：' }} {{ report }}</output>
    <sys-ui-dialog v-model:open="open" :title="locale === 'en' ? 'Prepare report' : '准备报表'" :close-on-mask="false">
        <template #header>
            <span v-if="reviewing">2/2 · {{ locale === 'en' ? 'Review' : '核对内容' }}</span>
            <span v-else>1/2 · {{ locale === 'en' ? 'Report options' : '报表选项' }}</span>
        </template>
        <sys-ui-checkbox v-if="!reviewing" v-model="includeCharts">{{
            locale === 'en' ? 'Include charts' : '包含图表'
        }}</sys-ui-checkbox>
        <div v-else role="status">
            <template v-if="includeCharts">{{
                locale === 'en' ? 'PDF with data and charts' : 'PDF 包含数据和图表'
            }}</template>
            <template v-else>{{ locale === 'en' ? 'PDF with data only' : 'PDF 仅包含数据' }}</template>
        </div>
        <template #footer>
            <template v-if="reviewing">
                <sys-ui-button @click="reviewing = false">{{ locale === 'en' ? 'Back' : '上一步' }}</sys-ui-button>
                <sys-ui-button variant="primary" @click="finish">{{
                    locale === 'en' ? 'Finish' : '完成'
                }}</sys-ui-button>
            </template>
            <sys-ui-button v-else variant="primary" @click="reviewing = true">{{
                locale === 'en' ? 'Next' : '下一步'
            }}</sys-ui-button>
        </template>
    </sys-ui-dialog>
</template>
