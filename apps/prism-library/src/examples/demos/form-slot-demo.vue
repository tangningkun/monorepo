<script setup lang="ts">
import { ref } from 'vue';
import {
    useI18n,
    SysUiForm,
    SysUiFormItem,
    SysUiInput,
    SysUiSelect,
    SysUiSwitch,
    SysUiButton,
    type SubmitPayload,
    type FormHandle,
} from '@prism/ui';
import type { Task } from '@prism/mock';
const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
type Draft = Pick<Task, 'title' | 'priority' | 'done'>;
const options = [
    { value: 'high', label: '高', labelEn: 'High' },
    { value: 'normal', label: '普通', labelEn: 'Normal' },
    { value: 'low', label: '低', labelEn: 'Low' },
];
const form = ref<FormHandle<Draft>>();
const draft = ref<Draft>({ title: '', priority: 'normal', done: false });
const result = ref<SubmitPayload<Draft>>();
function switchRecord() {
    form.value?.reset({ title: label('核对交付清单', 'Check deliverables'), priority: 'high', done: true });
    result.value = undefined;
}
</script>

<template>
    <sys-ui-form ref="form" v-model="draft" label-position="left" @submit="result = $event" @reset="result = undefined">
        <sys-ui-form-item
            v-slot="{ control }"
            path="title"
            :label="label('任务名称', 'Task name')"
            :rules="[{ required: true }]"
        >
            <sys-ui-input v-bind="control" :max-length="80" clearable />
        </sys-ui-form-item>
        <sys-ui-form-item v-slot="{ control }" path="priority" :label="label('优先级', 'Priority')">
            <sys-ui-select v-bind="control" :options="options" />
        </sys-ui-form-item>
        <sys-ui-form-item v-slot="{ control }" path="done" :label="label('已完成', 'Completed')">
            <sys-ui-switch v-bind="control" />
        </sys-ui-form-item>
        <template #actions="{ reset }">
            <sys-ui-button native-type="submit" variant="primary">{{
                label('查看快照', 'View snapshot')
            }}</sys-ui-button>
            <sys-ui-button @click="switchRecord">{{ label('切换记录', 'Switch record') }}</sys-ui-button>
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
