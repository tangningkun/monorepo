<script setup lang="ts">
import { ref } from 'vue';
import {
    Button as AButton,
    Drawer as ADrawer,
    Form as AForm,
    FormItem as AFormItem,
    Input as AInput,
    Switch as ASwitch,
} from 'ant-design-vue';
import { useI18n, useOverlayOpen } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言选择任务编辑界面的中文或英文文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const open = useOverlayOpen();
const saved = ref({ title: 'Prism', done: false });
const draft = ref({ ...saved.value });
/** 打开抽屉时复制已保存的值，取消编辑不改变原记录。 */
function edit() {
    draft.value = { ...saved.value };
    open.value = true;
}
/** 仅在确认时用去除标题首尾空白的草稿替换原记录。 */
function save() {
    saved.value = { ...draft.value, title: draft.value.title.trim() };
    open.value = false;
}
</script>

<template>
    <a-button type="primary" @click="edit">{{ label('编辑任务', 'Edit task') }}</a-button>
    <output>{{ saved.title }} · {{ saved.done ? label('已完成', 'Done') : label('待处理', 'Open') }}</output>
    <a-drawer v-model:open="open" width="min(378px, 100vw)" destroy-on-close :title="label('编辑任务', 'Edit task')">
        <a-form layout="vertical" :model="draft" @finish="save">
            <a-form-item
                name="title"
                :label="label('任务名称', 'Task name')"
                :rules="[{ required: true, whitespace: true, message: label('请输入任务名称', 'Enter a task name') }]"
            >
                <a-input v-model:value="draft.title" />
            </a-form-item>
            <a-form-item name="done" :label="label('已完成', 'Completed')">
                <a-switch v-model:checked="draft.done" />
            </a-form-item>
            <a-button html-type="submit" type="primary">{{ label('保存', 'Save') }}</a-button>
        </a-form>
        <template #footer
            ><a-button @click="open = false">{{ label('取消', 'Cancel') }}</a-button></template
        >
    </a-drawer>
</template>
