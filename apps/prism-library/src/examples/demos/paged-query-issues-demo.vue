<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton } from 'ant-design-vue';
import { fieldFor, matchFieldPath, PrismForm, useI18n, type FormHandle } from '@prism/ui';

const { locale } = useI18n();
const initial = { contacts: [{ email: '' }], note: '' };
const form = ref<FormHandle<typeof initial>>();
const field = fieldFor<typeof initial>();
const fields = computed(() => [
    field({
        path: 'note',
        label: locale.value === 'en' ? 'Reference' : '参考编号',
        editor: { kind: 'custom', slot: 'reference' },
    }),
    field({
        path: ['contacts', 0, 'email'],
        label: locale.value === 'en' ? 'Contact email' : '联系人邮箱',
        editor: { kind: 'input' },
    }),
]);
/** 模拟接口返回多条错误，优先定位有焦点目标的字段，不认识的路径放入摘要。 */
function report(members: string[]) {
    form.value?.setErrors(
        members.map((member) => ({
            path: matchFieldPath(member, fields.value, ['input']),
            message: locale.value === 'en' ? `Please check ${member}` : `请检查 ${member}`,
        })),
    );
}
</script>

<template>
    <prism-form ref="form" :fields="fields" :initial-values="initial">
        <template #reference><span>REF-120</span></template>
        <template #actions="{ reset }">
            <a-button @click="report(['Note', 'Input.Contacts[0].Email'])">{{
                locale === 'en' ? 'Field errors' : '字段错误'
            }}</a-button>
            <a-button @click="report(['Unknown'])">{{ locale === 'en' ? 'Unknown field' : '未知字段' }}</a-button>
            <a-button @click="reset()">{{ locale === 'en' ? 'Reset' : '重置' }}</a-button>
        </template>
    </prism-form>
</template>
