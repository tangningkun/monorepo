<script setup lang="ts">
import { computed, nextTick, onDeactivated, onScopeDispose, ref } from 'vue';
import {
    Alert as AAlert,
    Button as AButton,
    Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem,
    Select as ASelect,
    Step as AStep,
    Steps as ASteps,
} from 'ant-design-vue';
import { fieldFor, PrismForm, useI18n, type FieldIssue, type FormHandle, type SubmitPayload } from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

interface Draft {
    name: string;
    quantity: number | null;
    method: 'pickup' | 'ship';
    address: string;
}
type Delivery = { name: string; quantity: number | null } & (
    { method: 'pickup' } | { method: 'ship'; address: string }
);

const { locale } = useI18n();
/** 保留业务键和当前草稿，仅本地化文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const blank: Draft = { name: '', quantity: null, method: 'ship', address: '' };
const draft = ref<Draft>({ ...blank });
const step = ref(0);
const form = ref<FormHandle<Draft>>();
const stepHeading = ref<HTMLElement>();
const saved = ref<Delivery>();
const failure = ref(false);
const submitting = ref(false);
let pending: AbortController | undefined;
const titles = computed(() => [
    label('基本信息', 'Basics'),
    label('交付设置', 'Delivery'),
    label('确认摘要', 'Review'),
]);
const field = fieldFor<Draft>();
const errors = computed(() => ({
    name: label('请输入交付名称', 'Enter a delivery name'),
    quantity: label('数量须为 1 至 100 的整数', 'Enter a whole quantity from 1 to 100'),
    address: label('请输入交付地址', 'Enter a delivery address'),
}));
/** 交付名称不能只包含空白字符。 */
const validateName = (value: string) => !!value.trim() || errors.value.name;
/** 单步骤允许 1 至 100 件，配送上限在复核时结合方式计算。 */
const validateQuantity = (value: number | null) =>
    (value !== null && Number.isInteger(value) && value >= 1 && value <= 100) || errors.value.quantity;
/** 地址只在配送时参与校验，空白地址视为未填写。 */
const validateAddress = (value: string) => !!value.trim() || errors.value.address;
const basicFields = computed(() => [
    field({
        path: 'name',
        label: label('交付名称', 'Delivery name'),
        editor: { kind: 'input', maxLength: 60 },
        rules: [{ required: true, message: errors.value.name, validate: validateName }],
    }),
    field({
        path: 'quantity',
        label: label('交付数量', 'Delivery quantity'),
        editor: { kind: 'number', min: 1, max: 100, precision: 0 },
        rules: [{ required: true, message: errors.value.quantity, validate: validateQuantity }],
    }),
]);
const deliveryFields = computed(() => [
    field({ path: 'method', label: label('交付方式', 'Delivery method'), editor: { kind: 'custom', slot: 'method' } }),
    field({
        path: 'address',
        label: label('交付地址', 'Delivery address'),
        editor: { kind: 'input', maxLength: 120 },
        visible: (model) => model.method === 'ship',
        rules: [{ required: true, message: errors.value.address, validate: validateAddress }],
    }),
]);

/** 用与当前步骤相同的规则复核已卸载字段，并应用需要两步信息的配送上限。 */
function review(model: Draft): { step: number; issue: FieldIssue<Draft> } | undefined {
    const name = validateName(model.name);
    if (name !== true) {
        return { step: 0, issue: { path: 'name', message: name } };
    }
    const quantity = validateQuantity(model.quantity);
    if (quantity !== true) {
        return { step: 0, issue: { path: 'quantity', message: quantity } };
    }
    if (model.method === 'ship') {
        const address = validateAddress(model.address);
        if (address !== true) {
            return { step: 1, issue: { path: 'address', message: address } };
        }
        if (model.quantity !== null && model.quantity > 20) {
            return {
                step: 0,
                issue: {
                    path: 'quantity',
                    message: label(
                        '配送最多 20 件，请调整数量或改为自提',
                        'Shipping allows at most 20 units. Adjust the quantity or choose pickup.',
                    ),
                },
            };
        }
    }
}

/** 切步时保留页面草稿，错误定位到重新挂载的字段。 */
async function go(index: number, issue?: FieldIssue<Draft>) {
    failure.value = false;
    step.value = index;
    await nextTick();
    if (issue) {
        form.value?.setErrors([issue]);
    } else {
        stepHeading.value?.focus();
    }
}

/** 当前步骤通过后保存草稿快照，再挂载下一步。 */
function advance({ model }: SubmitPayload<Draft>) {
    draft.value = { ...model };
    void go(step.value + 1);
}

/** 复核成功后仅登记一份交付单，自提结果不包含旧地址。 */
async function submit() {
    if (pending || saved.value) {
        return;
    }
    const model = { ...draft.value };
    const invalid = review(model);
    if (invalid) {
        await go(invalid.step, invalid.issue);
        return;
    }
    const controller = (pending = new AbortController());
    failure.value = false;
    submitting.value = true;
    try {
        await wait(controller.signal);
        const base = { name: model.name.trim(), quantity: model.quantity };
        saved.value =
            model.method === 'ship'
                ? { ...base, method: 'ship', address: model.address.trim() }
                : { ...base, method: 'pickup' };
    } catch {
        if (!controller.signal.aborted) {
            failure.value = true;
        }
    } finally {
        if (pending === controller) {
            pending = undefined;
            submitting.value = false;
        }
    }
}

/** 离开页面时停止提交，保留当前草稿。 */
function cancel() {
    pending?.abort();
    pending = undefined;
    submitting.value = false;
}
onDeactivated(cancel);
onScopeDispose(cancel);

/** 恢复空草稿，并清除当前错误和已保存结果。 */
function restore() {
    cancel();
    failNext.value = false;
    saved.value = undefined;
    draft.value = { ...blank };
    form.value?.reset({ ...blank });
    void go(0);
}
</script>

<template>
    <article id="template-wizard" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('分步表单', 'Form wizard')"
            :description="
                label(
                    '创建本地交付单。配送最多 20 件，自提最多 100 件。',
                    'Create a local delivery. Shipping allows up to 20 units; pickup allows up to 100.',
                )
            "
            @reset="restore"
        />
        <section class="m-card grid min-w-0 gap-4 p-4">
            <a-steps :current="step" :status="saved ? 'finish' : 'process'" class="wrap-anywhere" size="small">
                <a-step v-for="title in titles" :key="title" :title="title" />
            </a-steps>
            <h2 ref="stepHeading" class="m-title" tabindex="-1">{{ titles[step] }}</h2>
            <prism-form
                v-if="step < 2"
                :key="step"
                ref="form"
                v-model="draft"
                :fields="step === 0 ? basicFields : deliveryFields"
                @submit="advance"
            >
                <template #method="{ control }">
                    <a-select
                        v-bind="control"
                        class="w-full"
                        :options="[
                            { value: 'ship', label: label('配送', 'Shipping') },
                            { value: 'pickup', label: label('自提', 'Pickup') },
                        ]"
                    />
                </template>
                <template #actions>
                    <a-button v-if="step > 0" @click="go(step - 1)">{{ label('上一步', 'Back') }}</a-button>
                    <a-button html-type="submit" type="primary">{{ label('下一步', 'Continue') }}</a-button>
                </template>
            </prism-form>
            <template v-else>
                <a-descriptions bordered size="small" :column="1">
                    <a-descriptions-item :label="label('交付名称', 'Delivery name')">{{
                        saved?.name ?? draft.name
                    }}</a-descriptions-item>
                    <a-descriptions-item :label="label('交付数量', 'Delivery quantity')">{{
                        saved?.quantity ?? draft.quantity
                    }}</a-descriptions-item>
                    <a-descriptions-item :label="label('交付方式', 'Delivery method')">{{
                        (saved?.method ?? draft.method) === 'ship' ? label('配送', 'Shipping') : label('自提', 'Pickup')
                    }}</a-descriptions-item>
                    <a-descriptions-item
                        v-if="(saved?.method ?? draft.method) === 'ship'"
                        :label="label('交付地址', 'Delivery address')"
                        >{{ saved?.method === 'ship' ? saved.address : draft.address }}</a-descriptions-item
                    >
                </a-descriptions>
                <a-alert
                    v-if="saved"
                    type="success"
                    show-icon
                    :message="label('已保存 1 份交付单', '1 delivery saved')"
                />
                <template v-else>
                    <a-alert
                        v-if="failure"
                        type="error"
                        show-icon
                        :message="label('保存失败，草稿已保留，可重试', 'Save failed. The draft is kept; try again.')"
                    />
                    <div class="flex flex-wrap gap-2">
                        <a-button :disabled="submitting" @click="go(1)">{{ label('上一步', 'Back') }}</a-button>
                        <a-button type="primary" :loading="submitting" @click="submit">{{
                            label('提交交付单', 'Submit delivery')
                        }}</a-button>
                    </div>
                </template>
            </template>
        </section>
    </article>
</template>
