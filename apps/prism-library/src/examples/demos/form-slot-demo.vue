<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Input as AInput, Select as ASelect, Switch as ASwitch } from 'ant-design-vue';
import { useI18n, PrismForm, PrismFormItem, type SubmitPayload, type FormHandle } from '@prism/ui';
import type { Task } from '@prism/domain';
const { locale } = useI18n();
/** 按当前语言选择任务表单和优先级选项的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
type Draft = Pick<Task, 'title' | 'priority' | 'done'>;
const options = computed(() => [
    { value: 'high', label: label('高', 'High') },
    { value: 'normal', label: label('普通', 'Normal') },
    { value: 'low', label: label('低', 'Low') },
]);
const form = ref<FormHandle<Draft>>();
const draft = ref<Draft>({ title: '', priority: 'normal', done: false });
const result = ref<SubmitPayload<Draft>>();
/** 用另一条任务记录重置表单，并清除上一条记录的提交快照。 */
function switchRecord() {
    form.value?.reset({ title: label('核对交付清单', 'Check deliverables'), priority: 'high', done: true });
    result.value = undefined;
}
</script>

<template>
    <prism-form ref="form" v-model="draft" label-position="left" @submit="result = $event" @reset="result = undefined">
        <prism-form-item
            v-slot="{ control }"
            path="title"
            :label="label('任务名称', 'Task name')"
            :rules="[{ required: true }]"
        >
            <a-input v-bind="control" :maxlength="80" allow-clear />
        </prism-form-item>
        <prism-form-item v-slot="{ control }" path="priority" :label="label('优先级', 'Priority')">
            <a-select class="w-full" v-bind="control" :options="options" />
        </prism-form-item>
        <prism-form-item v-slot="{ checkedControl }" path="done" :label="label('已完成', 'Completed')">
            <a-switch v-bind="checkedControl" />
        </prism-form-item>
        <template #actions="{ reset }">
            <a-button html-type="submit" type="primary">{{ label('查看快照', 'View snapshot') }}</a-button>
            <a-button @click="switchRecord">{{ label('切换记录', 'Switch record') }}</a-button>
            <a-button @click="reset()">{{ label('重置', 'Reset') }}</a-button>
            <output v-if="result" class="wrap-anywhere">{{ JSON.stringify(result.model) }}</output>
        </template>
    </prism-form>
</template>
