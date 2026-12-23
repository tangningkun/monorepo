<script setup lang="ts">
import { computed, ref } from 'vue';
import {
    Checkbox as ACheckbox,
    Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const shouldHideUnchanged = ref(false);

/** 按当前语言返回调岗复核的字段名和展示值。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const fields = computed(() => [
    { id: 'account', name: label('账号', 'Account'), before: 'lin.chen' },
    {
        id: 'department',
        name: label('部门', 'Department'),
        before: label('采购部', 'Procurement'),
        after: label('财务部', 'Finance'),
    },
    { id: 'role', name: label('角色', 'Role'), before: label('采购员', 'Buyer'), after: label('审核员', 'Reviewer') },
    { id: 'office', name: label('办公地', 'Office'), before: label('上海', 'Shanghai') },
]);
const visibleFields = computed(() =>
    fields.value.filter((field) => !shouldHideUnchanged.value || field.after !== undefined),
);
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <div class="flex flex-wrap items-center gap-3">
            <a-checkbox v-model:checked="shouldHideUnchanged">{{ label('只看变更', 'Changes only') }}</a-checkbox>
            <output>{{ label(`显示 ${visibleFields.length} 项`, `Showing ${visibleFields.length} fields`) }}</output>
        </div>
        <a-descriptions :column="1" size="small" bordered>
            <a-descriptions-item v-for="field in visibleFields" :key="field.id" :label="field.name">
                <span class="inline-flex flex-wrap items-center gap-2">
                    <span v-if="field.after !== undefined" class="sr-only">{{ label('调岗前', 'Before') }}</span>
                    <span>{{ field.before }}</span>
                    <template v-if="field.after !== undefined">
                        <span aria-hidden="true">→</span>
                        <span class="sr-only">{{ label('调岗后', 'After') }}</span>
                        <strong>{{ field.after }}</strong>
                    </template>
                </span>
            </a-descriptions-item>
        </a-descriptions>
    </div>
</template>
