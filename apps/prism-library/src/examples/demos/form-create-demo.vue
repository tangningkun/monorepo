<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n, SysUiForm, SysUiButton, fieldFor, type SubmitPayload } from '@prism/ui';
import type { Task } from '@prism/mock';
const { locale } = useI18n();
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
    <sys-ui-form
        :initial-values="initial"
        :fields="fields"
        :columns="2"
        @submit="result = $event"
        @reset="result = undefined"
    >
        <template #actions="{ submitting, reset }">
            <sys-ui-button native-type="submit" variant="primary" :loading="submitting">{{
                label('新增任务', 'Add task')
            }}</sys-ui-button>
            <sys-ui-button @click="reset()">{{ label('重置', 'Reset') }}</sys-ui-button>
            <output v-if="result">{{ JSON.stringify(result.model) }}</output>
        </template>
    </sys-ui-form>
</template>

<style scoped lang="scss">
output {
    overflow-wrap: anywhere;
}
</style>
