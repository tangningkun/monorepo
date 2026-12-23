<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import {
    Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem,
    Radio as ARadio,
    RadioGroup as ARadioGroup,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const ACCOUNTS = {
    Lin: { alias: 'Lin Chen', email: 'lin@example.org', roleCount: 2, canSignIn: true },
    Mia: { alias: '   ', email: null, roleCount: 0, canSignIn: false },
};
const { locale } = useI18n();
const groupName = useId();
const accountId = ref<keyof typeof ACCOUNTS>('Lin');
const account = computed(() => ACCOUNTS[accountId.value]);

/** 根据当前语言返回账号字段或状态的文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);

/** 只替换缺失值和空白文本；保留数字 0，将布尔值显示为明确的是或否。 */
function formatValue(value: string | number | boolean | null | undefined) {
    if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
        return label('未填写', 'Not set');
    }
    if (typeof value === 'boolean') {
        return value ? label('是', 'Yes') : label('否', 'No');
    }
    return String(value);
}
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <a-radio-group
            v-model:value="accountId"
            :name="groupName"
            role="radiogroup"
            :aria-label="label('选择账号', 'Select account')"
        >
            <a-radio v-for="(_, id) in ACCOUNTS" :key="id" :value="id">{{ id }}</a-radio>
        </a-radio-group>
        <a-descriptions bordered size="small" :column="{ xs: 1, sm: 1, lg: 2 }" aria-live="polite">
            <a-descriptions-item :label="label('显示名', 'Display name')">{{
                formatValue(account.alias)
            }}</a-descriptions-item>
            <a-descriptions-item :label="label('邮箱', 'Email')">{{ formatValue(account.email) }}</a-descriptions-item>
            <a-descriptions-item :label="label('角色数', 'Roles')">{{
                formatValue(account.roleCount)
            }}</a-descriptions-item>
            <a-descriptions-item :label="label('允许登录', 'Can sign in')">{{
                formatValue(account.canSignIn)
            }}</a-descriptions-item>
        </a-descriptions>
    </div>
</template>
