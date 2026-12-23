<script setup lang="ts" generic="M extends object">
import { Form as AForm } from 'ant-design-vue';
import {
    computed,
    nextTick,
    onActivated,
    onBeforeUnmount,
    onDeactivated,
    provide,
    ref,
    shallowRef,
    triggerRef,
    watch,
} from 'vue';
import { useI18n } from '../../locales';
import { createForm } from '../core/form';
import { fieldKey } from '../core/path';
import type {
    FieldConfig,
    FieldIssue,
    FieldChange,
    FieldPath,
    FormHandle,
    SubmitPayload,
    SubmitAction,
    Trigger,
} from '../core/types';
import { formContext, type Values } from './context';
import PrismFormItem from './prism-form-item.vue';

const props = defineProps<{
    modelValue?: M;
    initialValues?: M;
    fields?: readonly (FieldConfig<M> & { editor: NonNullable<FieldConfig<M>['editor']> })[];
    columns?: number;
    labelPosition?: 'left' | 'top';
    disabled?: boolean;
    readonly?: boolean;
    validateOn?: readonly Trigger[];
    submitAction?: SubmitAction<M>;
}>();
const emit = defineEmits<{
    'update:modelValue': [value: M];
    'field-change': [change: FieldChange<M>];
    invalid: [issues: FieldIssue<M>[]];
    submit: [payload: SubmitPayload<M>];
    success: [saved: M];
    'submit-error': [error: unknown];
    reset: [model: M];
    cancel: [];
}>();
const { t } = useI18n();
const initial = props.modelValue ?? props.initialValues;
if (!initial) {
    throw new Error('PrismForm requires modelValue or initialValues');
}
const revision = shallowRef(0);
const resetVersion = ref(0);
const showSummary = ref(false);
const submitting = ref(false);
const summary = shallowRef<FieldIssue<M>[]>([]);
const targets = new Map<string, () => boolean>();
const columns = computed(() => Math.max(1, Math.floor(props.columns || 1)));
const notice = ref<HTMLElement>();
let composing = false;
let inactive = false;
let changeId = 0;
/** 按字段路径聚焦已挂载的输入控件，未注册的路径不处理。 */
function focus(path: FieldPath<M>) {
    return targets.get(fieldKey(path))?.() ?? false;
}
/** 渲染后按注册顺序尝试仍有错误的字段；自定义控件未提供焦点目标时回退到摘要。 */
function showIssues(issues: readonly FieldIssue<M>[]) {
    showSummary.value = issues.some((issue) => issue.path !== undefined);
    nextTick(() => {
        if (!inactive && !form.errors().some((issue) => issue.path !== undefined && focus(issue.path))) {
            notice.value?.focus();
        }
    });
}
const form = createForm<M>(
    initial,
    {
        /** 让表单引擎每次判断字段可用性时读取最新的全局禁用状态。 */
        get disabled() {
            return props.disabled;
        },
        /** 让后续编辑、校验和提交遵循父组件当前的只读设置。 */
        get readonly() {
            return props.readonly;
        },
        /** 为未单独指定触发时机的规则提供当前配置，未传时沿用引擎默认值。 */
        get validateOn() {
            return props.validateOn;
        },
        message: (code) => t(`ui.form.${code}`),
        /** 同步提交状态和错误摘要，字段错误清空时隐藏摘要，并通知表单项刷新。 */
        notify() {
            submitting.value = form.submitting;
            summary.value = form.summary;
            if (showSummary.value && !form.errors().some((issue) => issue.path !== undefined)) {
                showSummary.value = false;
            }
            triggerRef(revision);
        },
        /** 发出模型更新，下一轮渲染后仅为最近一次变更同步父组件确认的值。 */
        update(next) {
            emit('update:modelValue', next);
            const id = ++changeId;
            // 受控调用方可能拒绝或修正输入，以该轮更新完成后的外部值为准。
            nextTick(() => {
                if (id === changeId && props.modelValue && !inactive) {
                    form.replace(props.modelValue);
                }
            });
        },
        change: (event) => emit('field-change', event),
        submit: (payload) => emit('submit', payload),
        /** 提交校验未通过时上报错误，并在渲染后定位首个错误字段或提示区。 */
        invalid(issues) {
            emit('invalid', issues);
            showIssues(issues);
        },
        /** 保存成功后通知表单项丢弃旧草稿，再向外发送已保存的模型。 */
        success: (saved) => {
            resetVersion.value++;
            emit('success', saved);
        },
        /** 上报提交异常，仅在没有更具体的错误时补充通用失败提示。 */
        failure(error) {
            emit('submit-error', error);
            if (!form.errors().length) {
                setErrors([{ message: t('ui.form.saveFailed') }]);
            }
        },
    },
    props.initialValues,
);
provide(formContext, {
    form: form as unknown as ReturnType<typeof createForm<Values>>,
    revision,
    resetVersion,
    targets,
    columns: () => columns.value,
});
watch(
    () => props.modelValue,
    (next) => {
        if (next) {
            form.replace(next);
        }
    },
    { deep: true },
);
watch(
    () => [props.disabled, props.readonly],
    () => {
        form.suspend();
        if (!inactive) {
            form.resume();
        }
    },
);
/** 接收外部校验结果，将字段或表单级错误交给引擎并定位首个问题。 */
function setErrors(issues: readonly FieldIssue<M>[]) {
    form.setErrors(issues);
    if (issues.length) {
        showIssues(form.errors());
    }
}
/** 丢弃编辑草稿并恢复基线；传入新模型时同时替换后续重置基线。 */
function reset(next?: M) {
    resetVersion.value++;
    form.reset(next);
    emit('reset', form.model);
}
/** 中断当前提交并回到原基线，向调用方发送取消而非重置事件。 */
function cancel() {
    resetVersion.value++;
    form.cancel();
    emit('cancel');
}
/** 仅在表单激活且输入法结束组词后执行校验和提交，结果由表单事件通知。 */
async function submit() {
    if (!composing && !inactive) {
        await form.submit(props.submitAction);
    }
}
/** 页面停用或卸载时中断异步操作，并使尚未执行的模型回填失效。 */
function stop() {
    inactive = true;
    composing = false;
    changeId++;
    form.suspend();
}
onBeforeUnmount(stop);
onDeactivated(stop);
onActivated(() => {
    if (inactive) {
        inactive = false;
        form.resume();
    }
});
defineExpose<FormHandle<M>>({
    /** 按提交规则校验指定字段并返回错误，省略路径时校验整张表单，不触发保存。 */
    validate: (paths) => form.validate(paths),
    /** 仅对单条字段路径执行提交校验，返回该字段的错误列表。 */
    validateField: (path) => form.validate([path]),
    clearErrors: form.clearErrors,
    setErrors,
    focus,
    reset,
    submit,
    cancel,
});
</script>

<template>
    <a-form
        class="prism-form @container grid w-full min-w-0 grid-cols-1"
        novalidate
        :aria-busy="submitting"
        :data-label="labelPosition || 'top'"
        :style="{ '--form-columns': columns }"
        @submit.prevent="submit"
        @reset.prevent="reset()"
        @compositionstart="composing = true"
        @compositionend="composing = false"
        @focusout="composing = false"
    >
        <div class="fields grid grid-cols-[repeat(var(--form-columns),minmax(0,1fr))] items-start gap-x-4 gap-y-0.5">
            <prism-form-item v-for="field in fields" :key="fieldKey(field.path)" v-bind="field">
                <template v-if="field.editor.kind === 'custom'" #default="scope">
                    <slot :name="field.editor.slot" v-bind="scope" />
                </template>
            </prism-form-item>
            <slot />
        </div>
        <div v-if="$slots.actions" class="actions flex flex-wrap items-center gap-2.5">
            <slot name="actions" v-bind="{ submitting, reset, submit, cancel }" />
        </div>
        <div
            v-if="summary.length || showSummary"
            ref="notice"
            class="mt-3 rounded-(--m-radius-md) bg-[color-mix(in_srgb,var(--m-negative)_9%,transparent)] p-3 wrap-anywhere text-(--m-negative)"
            tabindex="-1"
            :role="summary.length ? 'alert' : 'status'"
        >
            <p v-if="showSummary">{{ t('ui.form.review') }}</p>
            <p v-for="(issue, index) in summary" :key="index">{{ issue.message }}</p>
        </div>
    </a-form>
</template>

<style scoped>
.actions > :slotted(output) {
    padding-top: 0;
    overflow-wrap: anywhere;
}

@container (width <= 480px) {
    .fields {
        --form-columns: 1;
    }
}
</style>
