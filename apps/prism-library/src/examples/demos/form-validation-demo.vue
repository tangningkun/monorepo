<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n, SysUiForm, SysUiButton, SysUiSwitch, fieldFor, type FormHandle, type SubmitAction } from '@prism/ui';
import { mockDelay } from '@prism/mock';
const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const initial = { title: '', start: 1, end: 3 };
type Draft = typeof initial;
const form = ref<FormHandle<Draft>>();
const fail = ref(true);
const count = ref(0);
const field = fieldFor<Draft>();
const fields = computed(() => [
    field({
        path: 'title',
        label: label('计划名称', 'Plan name'),
        hint: label(
            '输入 Prism 测试重名，输入 Demo 测试服务端字段错误。',
            'Try Prism for a duplicate or Demo for a server field error.',
        ),
        span: 2,
        editor: { kind: 'input' },
        rules: [
            { required: true },
            {
                trigger: ['change', 'blur'],
                async validate(value, _, signal) {
                    await mockDelay(360, signal);
                    return value.trim().toLowerCase() === 'prism' ? label('名称已存在', 'Name already exists') : true;
                },
            },
        ],
    }),
    field({
        path: 'start',
        label: label('开始日', 'First day'),
        editor: { kind: 'number', min: 1, max: 31 },
        rules: [{ required: true }],
    }),
    field({
        path: 'end',
        label: label('结束日', 'Last day'),
        editor: { kind: 'number', min: 1, max: 31 },
        dependsOn: ['start'],
        rules: [
            { required: true },
            {
                validate: (v, m) =>
                    v >= m.start || label('结束日不能早于开始日', 'Last day must be on or after the first day'),
            },
        ],
    }),
]);
const save: SubmitAction<Draft> = async ({ model }, signal) => {
    await mockDelay(500, signal);
    if (model.title.trim().toLowerCase() === 'demo') {
        throw new Error('reserved');
    }
    if (fail.value) {
        fail.value = false;
        throw new Error('offline');
    }
    return { ...model, title: model.title.trim() };
};
function showError(error: unknown) {
    const reserved = error instanceof Error && error.message === 'reserved';
    form.value?.setErrors([
        reserved
            ? { path: 'title', message: label('这是保留名称', 'This name is reserved') }
            : { message: label('保存失败，输入已保留。请重试。', 'Save failed. Your draft is intact. Try again.') },
    ]);
}
</script>

<template>
    <sys-ui-form
        ref="form"
        :fields="fields"
        :initial-values="initial"
        :columns="2"
        :submit-action="save"
        @submit-error="showError"
        @success="count++"
    >
        <template #actions="{ submitting, cancel }">
            <sys-ui-button native-type="submit" variant="primary" :loading="submitting">{{
                label('保存计划', 'Save plan')
            }}</sys-ui-button>
            <sys-ui-button @click="cancel()">{{ label('取消', 'Cancel') }}</sys-ui-button>
            <sys-ui-switch v-model="fail">{{ label('下次保存失败', 'Fail next save') }}</sys-ui-switch>
            <output>{{ label('保存次数', 'Saves') }} · {{ count }}</output>
        </template>
    </sys-ui-form>
</template>
