<script setup lang="ts">
import {
    Button as AButton,
    Cascader as ACascader,
    Checkbox as ACheckbox,
    DatePicker as ADatePicker,
    FormItem as AFormItem,
    Input as AInput,
    InputNumber as AInputNumber,
    RangePicker as ARangePicker,
    Select as ASelect,
    Switch as ASwitch,
    Textarea as ATextarea,
    TreeSelect as ATreeSelect,
} from 'ant-design-vue';
import type { Dayjs } from 'dayjs';
import { computed, inject, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { parseNumber } from '../../core/numbers';
import type { Option } from '../../core/types';
import { useI18n, useOptionLabel } from '../../locales';
import type { FieldConfig } from '../core/types';
import { fieldKey } from '../core/path';
import { formContext } from './context';

const props = defineProps<FieldConfig<any>>();
const { t } = useI18n();
const context = inject(formContext);
if (!context) {
    throw new Error('PrismFormItem requires PrismForm');
}
const { form, revision, targets, columns, resetVersion } = context;
const id = useId();
const element = ref<HTMLElement>();
const numberDraft = ref<string>();
/** 在表单校验时检查尚未写入模型的数字文本，无效时返回本地化错误。 */
function draftError() {
    if (
        props.editor?.kind === 'number' &&
        numberDraft.value !== undefined &&
        parseNumber(numberDraft.value, props.editor) === undefined
    ) {
        return t('ui.form.invalidNumber');
    }
}
let unregister: (() => void) | undefined;
let key: string;
/** 字段更换路径或卸载时同时注销校验和聚焦目标。 */
function release() {
    unregister?.();
    targets.delete(key);
}
watch(
    () => ({ ...props }),
    (field) => {
        const next = fieldKey(field.path);
        if (next !== key) {
            release();
            key = next;
            unregister = form.register(field, draftError);
            targets.set(key, () => {
                const target = element.value?.querySelector<HTMLElement>(`[id="${id}"]`);
                const input = target?.querySelector<HTMLElement>('input, textarea, button') ?? target;
                if (!input || !input.isConnected || state.value.disabled || state.value.readonly) {
                    return false;
                }
                input.focus();
                return input.matches(':focus-within');
            });
        } else {
            form.configure(field);
        }
    },
    { immediate: true, deep: true },
);
onBeforeUnmount(release);
const state = computed(() => {
    void revision.value;
    return { ...form.getState(props.path), model: form.model };
});
const required = computed(() => props.rules?.some((rule) => rule.required));
const span = computed(() => Math.max(1, Math.min(columns(), Math.floor(props.span || 1))));
watch(
    [
        resetVersion,
        () => state.value.value,
        () => state.value.visible,
        () => state.value.disabled,
        () => state.value.readonly,
        () => props.editor?.kind,
        () => fieldKey(props.path),
    ],
    () => {
        numberDraft.value = undefined;
    },
);
/** 将 value 或 checked 的更新交给表单引擎处理依赖与校验。 */
function updateValue(next: unknown) {
    form.change(props.path, next);
}
/** 回车或失焦时提交有效的数字草稿；组词期间不处理，无效输入阻止回车提交。 */
function commitNumber(event?: KeyboardEvent) {
    if (event?.isComposing || numberDraft.value === undefined || props.editor?.kind !== 'number') {
        return;
    }
    const value = parseNumber(numberDraft.value, props.editor);
    if (value === undefined) {
        if (event) {
            event.preventDefault();
            void form.validate([props.path], 'blur');
        }
        return;
    }
    applyNumber(value);
}
/** 写入解析后的数值，等受控模型回填后再清除本地草稿。 */
function applyNumber(value: number | string | null) {
    updateValue(value);
    nextTick(() => {
        numberDraft.value = undefined;
    });
}
/** Escape 优先取消数字草稿，避免同一次按键同时关闭外层对话框。 */
function discardDraft(event: KeyboardEvent) {
    if (!event.isComposing && numberDraft.value !== undefined) {
        event.preventDefault();
        event.stopPropagation();
        numberDraft.value = undefined;
    }
}
/** 失焦时先提交数字草稿，表单提交期间不重复触发字段校验。 */
function blur() {
    commitNumber();
    if (!form.submitting) {
        void form.validate([props.path], 'blur');
    }
}
const common = computed(() => {
    const { disabled, readonly, issues } = state.value;
    return {
        id,
        disabled,
        'aria-readonly': readonly || undefined,
        'aria-required': required.value || undefined,
        'aria-labelledby': `${id}-label`,
        'aria-invalid': issues.length ? true : undefined,
        'aria-describedby':
            [props.hint ? `${id}-hint` : '', issues.length ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
        onBlur: blur,
    };
});
const control = computed(() => ({
    ...common.value,
    value: state.value.value as any,
    readonly: state.value.readonly,
    'onUpdate:value': updateValue,
}));
const checkedControl = computed(() => ({
    ...common.value,
    checked: !!state.value.value,
    'onUpdate:checked': updateValue,
}));
const choiceControl = computed(() => ({
    ...control.value,
    disabled: state.value.disabled || state.value.readonly,
}));
const blockedOptions = computed(() => state.value.loading || state.value.failed);
/** 只接受可核实的选项，避免未关闭的旧弹层回写选择。 */
function updateChoice(next: unknown) {
    if (!blockedOptions.value) {
        updateValue(next);
    }
}
const optionControl = computed(() => ({
    ...choiceControl.value,
    disabled: choiceControl.value.disabled || blockedOptions.value,
    'onUpdate:value': updateChoice,
}));
const optionLabel = useOptionLabel();
type Choice = { value: Option['value']; label: string; disabled?: boolean; children?: Choice[] };
/** 将字段选项递归转换为 Ant 所需的本地化节点，不修改业务键和禁用状态。 */
function choices(options: readonly Option[]): Choice[] {
    return options.map((option) => ({
        value: option.value,
        label: optionLabel(option),
        disabled: option.disabled,
        children: option.children?.length ? choices(option.children) : undefined,
    }));
}
const options = computed(() =>
    choices(
        state.value.options ?? (props.editor && 'options' in props.editor ? props.editor.options : undefined) ?? [],
    ),
);
/** 按本地日历日禁用日期编辑器区间以外的选项，允许选择两个端点。 */
function disabledDate(date: Dayjs) {
    const editor = props.editor;
    if (editor?.kind !== 'date') {
        return false;
    }
    const day = date.format('YYYY-MM-DD');
    return !!((editor.min && day < editor.min) || (editor.max && day > editor.max));
}
</script>

<template>
    <div
        v-if="state.visible"
        ref="element"
        class="prism-form-item grid min-w-0 gap-[7px] text-[length:var(--m-font-md)] wrap-anywhere"
        :style="{ '--form-span': span }"
    >
        <label :id="id + '-label'" class="font-[550]" :for="id"
            >{{ label }}<span v-if="required" class="text-(--m-negative)" aria-hidden="true"> *</span></label
        >
        <div class="body min-w-0">
            <a-form-item no-style :auto-link="false" :validate-status="state.issues.length ? 'error' : ''">
                <slot :control="control" :checked-control="checkedControl" :model="state.model" :errors="state.issues">
                    <a-input
                        v-if="!editor || editor.kind === 'input'"
                        v-bind="control"
                        :placeholder="editor?.placeholder"
                        :maxlength="editor?.maxLength"
                    />
                    <a-textarea
                        v-else-if="editor.kind === 'textarea'"
                        v-bind="control"
                        :rows="4"
                        :placeholder="editor.placeholder"
                        :maxlength="editor.maxLength"
                    />
                    <a-input-number
                        v-else-if="editor.kind === 'number'"
                        v-bind="common"
                        class="w-full!"
                        :readonly="state.readonly"
                        :value="numberDraft ?? control.value ?? ''"
                        :min="editor.min"
                        :max="editor.max"
                        :step="editor.step"
                        :precision="editor.precision"
                        :formatter="() => numberDraft ?? String(control.value ?? '')"
                        :parser="(text) => text ?? ''"
                        @input="numberDraft = $event"
                        @press-enter="commitNumber"
                        @step="applyNumber"
                        @keydown.esc="discardDraft"
                    />
                    <a-range-picker
                        v-else-if="editor.kind === 'date' && editor.range"
                        v-bind="choiceControl"
                        class="w-full"
                        value-format="YYYY-MM-DD"
                        :disabled-date="disabledDate"
                    />
                    <a-date-picker
                        v-else-if="editor.kind === 'date'"
                        v-bind="choiceControl"
                        class="w-full"
                        value-format="YYYY-MM-DD"
                        :disabled-date="disabledDate"
                    />
                    <a-checkbox
                        v-else-if="editor.kind === 'checkbox'"
                        v-bind="checkedControl"
                        @click="state.readonly && $event.preventDefault()"
                    />
                    <a-switch v-else-if="editor.kind === 'switch'" v-bind="checkedControl" />
                    <a-select
                        v-else-if="editor.kind === 'select'"
                        v-bind="optionControl"
                        class="w-full"
                        :options="options"
                        :mode="editor.multiple ? 'multiple' : undefined"
                        :loading="state.loading"
                    />
                    <a-tree-select
                        v-else-if="editor.kind === 'treeSelect'"
                        v-bind="optionControl"
                        class="w-full"
                        :tree-data="options"
                        :field-names="{ label: 'label' }"
                        :multiple="editor.multiple"
                        :tree-checkable="editor.multiple"
                        :show-checked-strategy="ATreeSelect.SHOW_ALL"
                    />
                    <a-cascader
                        v-else-if="editor.kind === 'cascader'"
                        v-bind="optionControl"
                        class="w-full!"
                        :options="options"
                        :multiple="editor.multiple"
                        :show-checked-strategy="ACascader.SHOW_CHILD"
                    />
                </slot>
            </a-form-item>
            <p v-if="hint" :id="id + '-hint'" class="mt-[5px] mb-0 text-[length:var(--m-font-sm)] text-(--m-muted)">
                {{ hint }}
            </p>
            <p v-if="state.loading" class="mt-[5px] mb-0 text-[length:var(--m-font-sm)] text-(--m-muted)" role="status">
                {{ t('ui.loading') }}
            </p>
            <a-button v-if="state.failed" type="text" size="small" @click="form.retry(path)">{{
                t('ui.form.retry')
            }}</a-button>
            <div
                :id="id + '-error'"
                class="error min-h-[calc(1.6em+4px)] pt-1 text-[length:var(--m-font-sm)] leading-[1.6] text-(--m-negative)"
                :role="state.issues.length ? 'alert' : undefined"
            >
                <p v-for="(issue, index) in state.issues" :key="index" class="m-0">{{ issue.message }}</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
@container (width > 480px) {
    .prism-form[data-label='left'] .prism-form-item {
        grid-template-columns: minmax(5em, 26%) minmax(0, 1fr);
        align-items: baseline;
    }
}

@container (width <= 480px) {
    .prism-form-item {
        --form-span-mobile: 1;
    }
}

.prism-form-item {
    grid-column: span var(--form-span-mobile, var(--form-span));
}
</style>
