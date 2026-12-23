<script setup lang="ts">
import { ref, useId } from 'vue';
import {
    Button as AButton,
    Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const RESOURCE_IDS = [
    'finance.reports.consolidatedRevenueAndAdjustmentsByLegalEntityAndAccountingPeriod',
    'finance.reports.intercompanyTransactionsPendingMonthlyReconciliation',
];
const { locale } = useI18n();
const scopeId = useId();
const isExpanded = ref(false);

/** 返回审计员权限和展开操作的本地化文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
</script>

<template>
    <a-descriptions class="w-full" layout="vertical" :column="1" :colon="false" :title="label('审计员', 'Auditor')">
        <template #extra>
            <a-button
                size="small"
                :aria-expanded="isExpanded"
                :aria-controls="scopeId"
                @click="isExpanded = !isExpanded"
            >
                {{ isExpanded ? label('收起资源', 'Hide resources') : label('查看资源', 'Show resources') }}
            </a-button>
        </template>
        <a-descriptions-item :label="label('访问权限', 'Access')">
            {{ label('只读，不可导出或修改报表。', 'Read only. Reports cannot be exported or changed.') }}
        </a-descriptions-item>
        <a-descriptions-item :label="label('数据范围', 'Data scope')">
            <span class="min-w-0">
                {{ label('财务部的两份月报', 'Two monthly reports from Finance') }}
                <span v-show="isExpanded" :id="scopeId" class="block">
                    <code v-for="id in RESOURCE_IDS" :key="id" class="mt-2 block wrap-anywhere whitespace-normal">{{
                        id
                    }}</code>
                </span>
            </span>
        </a-descriptions-item>
    </a-descriptions>
</template>
