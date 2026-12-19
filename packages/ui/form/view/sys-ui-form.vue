<script setup lang="ts" generic="M extends object">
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
import { useI18n } from '../../i18n';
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
import SysUiFormItem from './sys-ui-form-item.vue';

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
    throw new Error('SysUiForm requires modelValue or initialValues');
}
const revision = shallowRef(0);
const resetVersion = ref(0);
const showSummary = ref(false);
const submitting = ref(false);
const summary = shallowRef<FieldIssue<M>[]>([]);
const targets = new Map<string, () => void>();
const columns = computed(() => Math.max(1, Math.floor(props.columns || 1)));
const notice = ref<HTMLElement>();
let composing = false;
let inactive = false;
let changeId = 0;
function focus(path: FieldPath<M>) {
    targets.get(fieldKey(path))?.();
}
function showIssues(issues: readonly FieldIssue<M>[]) {
    showSummary.value = issues.some((issue) => issue.path !== undefined);
    const first = issues.find((issue) => issue.path !== undefined && targets.has(fieldKey(issue.path)));
    nextTick(() => {
        if (first?.path !== undefined) {
            focus(first.path);
        } else {
            notice.value?.focus();
        }
    });
}
const form = createForm<M>(
    initial,
    {
        get disabled() {
            return props.disabled;
        },
        get readonly() {
            return props.readonly;
        },
        get validateOn() {
            return props.validateOn;
        },
        message: (code) => t(`ui.form.${code}`),
        notify() {
            submitting.value = form.submitting;
            summary.value = form.summary;
            if (showSummary.value && !form.errors().some((issue) => issue.path !== undefined)) {
                showSummary.value = false;
            }
            triggerRef(revision);
        },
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
        invalid(issues) {
            emit('invalid', issues);
            showIssues(issues);
        },
        success: (saved) => {
            resetVersion.value++;
            emit('success', saved);
        },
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
function setErrors(issues: readonly FieldIssue<M>[]) {
    form.setErrors(issues);
    if (issues.length) {
        showIssues(form.errors());
    }
}
function reset(next?: M) {
    resetVersion.value++;
    form.reset(next);
    emit('reset', form.model);
}
function cancel() {
    resetVersion.value++;
    form.cancel();
    emit('cancel');
}
async function submit() {
    if (!composing && !inactive) {
        await form.submit(props.submitAction);
    }
}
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
    validate: (paths) => form.validate(paths),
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
    <form
        class="sys-ui-form"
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
        <div
            v-if="summary.length || showSummary"
            ref="notice"
            class="summary"
            tabindex="-1"
            :role="summary.length ? 'alert' : 'status'"
        >
            <p v-if="showSummary">{{ t('ui.form.review') }}</p>
            <p v-for="(issue, index) in summary" :key="index">{{ issue.message }}</p>
        </div>
        <div class="fields">
            <sys-ui-form-item v-for="field in fields" :key="fieldKey(field.path)" v-bind="field">
                <template v-if="field.editor.kind === 'custom'" #default="scope">
                    <slot :name="field.editor.slot" v-bind="scope" />
                </template>
            </sys-ui-form-item>
            <slot />
        </div>
        <div v-if="$slots.actions" class="actions">
            <slot name="actions" v-bind="{ submitting, reset, submit, cancel }" />
        </div>
    </form>
</template>

<style scoped lang="scss">
@container (width <= 480px) {
    .fields {
        --form-columns: 1;
    }
}

.sys-ui-form {
    width: 100%;
    min-width: 0;
    container-type: inline-size;
    display: grid;
    gap: 0;
    grid-template-columns: minmax(0, 1fr);
}

.fields {
    display: grid;
    gap: 2px 16px;
    align-items: start;
    grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
}

.actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
}

.summary {
    margin-bottom: 14px;
    padding: 12px;
    border-radius: var(--m-radius-md);
    background: color-mix(in srgb, var(--m-negative) 9%, transparent);
    color: var(--m-negative);
    overflow-wrap: anywhere;
}
</style>
