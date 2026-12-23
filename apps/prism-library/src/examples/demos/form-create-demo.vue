<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { useI18n, PrismForm, fieldFor, type SubmitPayload } from '@prism/ui';
import type { Task } from '@prism/domain';
const { locale } = useI18n();
/** 按当前语言选择新建任务表单的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
type Draft = Pick<Task, 'title' | 'priority' | 'done'>;
const options = [
    { value: 'high', label: '高', labelEn: 'High' },
    { value: 'normal', label: '普通', labelEn: 'Normal' },
    { value: 'low', label: '低', labelEn: 'Low' },
];
const initial: Draft = { title: '', priority: 'normal', done: false };
const field = fieldFor<Draft>();
const fields = computed(() => [
    field({
        path: 'title',
        label: label('任务名称', 'Task name'),
        span: 2,
        editor: { kind: 'input', placeholder: label('例如，复核月报', 'Review the monthly report'), maxLength: 80 },
        rules: [{ required: true }],
    }),
    field({ path: 'priority', label: label('优先级', 'Priority'), editor: { kind: 'select', options } }),
    field({ path: 'done', label: label('已完成', 'Completed'), editor: { kind: 'switch' } }),
]);
const result = ref<SubmitPayload<Draft>>();
</script>

<template>
    <prism-form
        :initial-values="initial"
        :fields="fields"
        :columns="2"
        @submit="result = $event"
        @reset="result = undefined"
    >
        <template #actions="{ submitting, reset }">
            <a-button html-type="submit" type="primary" :loading="submitting">{{
                label('新增任务', 'Add task')
            }}</a-button>
            <a-button @click="reset()">{{ label('重置', 'Reset') }}</a-button>
            <output v-if="result" class="wrap-anywhere">{{ JSON.stringify(result.model) }}</output>
        </template>
    </prism-form>
</template>
