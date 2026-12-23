<script setup lang="ts">
import { computed, ref } from 'vue';
import { PrismDataGrid, PrismDataGridColumn, useI18n, type RowKey, type SummarySpec } from '@prism/ui';

interface Task {
    id: string;
    team: string;
    task: string;
    owner: string;
    hours: number;
    deliverable: string;
}

const { locale } = useI18n();
/** 按当前语言选择分组任务表的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const rows = computed<Task[]>(() => {
    const design = label('设计组', 'Design');
    const engineering = label('研发组', 'Engineering');
    return [
        {
            id: 'T-41',
            team: design,
            task: label('用户访谈', 'User interviews'),
            owner: 'Mia',
            hours: 8,
            deliverable: label('五位试用用户的访谈纪要', 'Interview notes from five trial users'),
        },
        {
            id: 'T-42',
            team: design,
            task: label('结算页原型', 'Checkout prototype'),
            owner: 'Leo',
            hours: 12,
            deliverable: label('桌面与移动端交互原型', 'Interactive desktop and mobile prototypes'),
        },
        {
            id: 'T-43',
            team: engineering,
            task: label('运费计算', 'Shipping rates'),
            owner: 'Alex',
            hours: 16,
            deliverable: label('按地区计费的接口与测试', 'Shipping rate API and tests for each region'),
        },
        {
            id: 'T-44',
            team: engineering,
            task: label('订单通知', 'Order alerts'),
            owner: 'Sam',
            hours: 6,
            deliverable: label('中英文发货邮件模板', 'Dispatch email templates in Chinese and English'),
        },
    ];
});
const expandedKeys = ref<RowKey[]>(['T-41']);
const summaries: SummarySpec[] = [{ id: 'teamHours', column: 'hours', op: 'sum', scope: 'group' }];
</script>

<template>
    <prism-data-grid
        v-model:expanded-keys="expandedKeys"
        row-key="id"
        :rows="rows"
        :default-query="{ groupBy: [{ column: 'team', direction: 'asc' }] }"
        :summaries="summaries"
        :paging="false"
        groupable
    >
        <prism-data-grid-column id="team" field="team" :title="label('团队', 'Team')" sortable />
        <prism-data-grid-column id="task" field="task" :title="label('任务', 'Task')" sortable searchable />
        <prism-data-grid-column
            id="owner"
            field="owner"
            :title="label('负责人', 'Owner')"
            sortable
            searchable
            filterable
        />
        <prism-data-grid-column id="hours" field="hours" :title="label('预计工时', 'Hours')" align="right" sortable />
        <template #detail="{ row }">
            <strong>{{ row.id }} · {{ label('交付物：', 'Deliverable:') }}</strong> {{ row.deliverable }}
        </template>
    </prism-data-grid>
</template>
