<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';
import {
    Button as AButton,
    Radio as ARadio,
    RadioGroup as ARadioGroup,
    Steps as ASteps,
    type StepsProps,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 根据当前语言返回租户开通步骤和操作文案。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const AVAILABLE_GB = 60;
const quotaName = useId();
const quotaRef = ref<HTMLDivElement>();
const quotaGb = ref(100);
const status = ref<NonNullable<StepsProps['status']>>('wait');
const items = computed(() => [
    { title: getLabel('登记租户', 'Register'), disabled: true },
    { title: getLabel('分配空间', 'Allocate'), disabled: true },
    { title: getLabel('启用', 'Activate'), disabled: true },
]);
const step = computed(
    () =>
        ({
            wait: {
                index: 0,
                action: getLabel('开始开通', 'Start provisioning'),
                feedback: getLabel('尚未开始开通', 'Provisioning has not started'),
            },
            process: {
                index: 1,
                action: getLabel('分配空间', 'Allocate storage'),
                feedback: getLabel('登记完成，请分配空间', 'Registered. Choose a storage quota.'),
            },
            error: {
                index: 1,
                action: getLabel('重试分配', 'Retry allocation'),
                feedback: getLabel(
                    '分配失败，请选择较小的配额再重试',
                    'Allocation failed. Choose a smaller quota and retry.',
                ),
            },
            finish: {
                index: 2,
                action: getLabel('重新演示', 'Start over'),
                feedback: getLabel(`租户已开通 · ${quotaGb.value} GB`, `Tenant ready · ${quotaGb.value} GB`),
            },
        })[status.value],
);

/** 只在首次开通时登记；进入分配步骤或分配失败后，将焦点移回已选配额。 */
async function advanceProvisioning() {
    if (status.value === 'wait') {
        status.value = 'process';
    } else if (status.value === 'finish') {
        status.value = 'wait';
        quotaGb.value = 100;
    } else {
        status.value = quotaGb.value > AVAILABLE_GB ? 'error' : 'finish';
    }
    if (step.value.index === 1) {
        await nextTick();
        quotaRef.value?.querySelector<HTMLInputElement>('input:checked')?.focus();
    }
}
</script>

<template>
    <div
        class="grid w-full grid-cols-1 gap-3 wrap-anywhere motion-reduce:**:transition-none! motion-reduce:[&_*::after]:transition-none!"
    >
        <a-steps :current="step.index" :status="status" :items="items" size="small" />
        <div ref="quotaRef" class="flex flex-wrap items-center gap-2">
            <strong>Prism North</strong>
            <span>{{ getLabel('可用空间', 'Available') }} · {{ AVAILABLE_GB }} GB</span>
            <a-radio-group
                v-model:value="quotaGb"
                role="radiogroup"
                :name="quotaName"
                :aria-label="getLabel('存储配额', 'Storage quota')"
                :disabled="step.index !== 1"
            >
                <a-radio :value="20">20 GB</a-radio>
                <a-radio :value="100">100 GB</a-radio>
            </a-radio-group>
        </div>
        <div class="flex flex-wrap items-center gap-3">
            <a-button
                type="primary"
                :disabled="status === 'error' && quotaGb > AVAILABLE_GB"
                @click="advanceProvisioning"
            >
                {{ step.action }}
            </a-button>
            <output :class="{ 'text-(--m-negative)': status === 'error' }">{{ step.feedback }}</output>
        </div>
    </div>
</template>
