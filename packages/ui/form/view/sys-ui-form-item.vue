<script setup lang="ts">
import { computed, inject, onBeforeUnmount, provide, ref, useId, watch } from 'vue';
import { controlDraftKey, type ControlDraft } from '../../foundation/model';
import { useI18n } from '../../i18n';
import SysUiInput from '../../controls/sys-ui-input.vue';
import SysUiTextarea from '../../controls/sys-ui-textarea.vue';
import SysUiSelect from '../../controls/sys-ui-select.vue';
import SysUiTreeSelect from '../../controls/sys-ui-tree-select.vue';
import SysUiCascader from '../../controls/sys-ui-cascader.vue';
import SysUiNumberInput from '../../controls/sys-ui-number-input.vue';
import SysUiDatePicker from '../../controls/sys-ui-date-picker.vue';
import SysUiCheckbox from '../../controls/sys-ui-checkbox.vue';
import SysUiSwitch from '../../controls/sys-ui-switch.vue';
import SysUiButton from '../../controls/sys-ui-button.vue';
import type { FieldConfig } from '../core/types';
import { fieldKey } from '../core/path';
import { formContext } from './context';

const props = defineProps<FieldConfig<any>>();
const { t } = useI18n();
const context = inject(formContext);
if (!context) {
    throw new Error('SysUiFormItem requires SysUiForm');
}
const { form, revision, targets, columns, resetVersion } = context;
const drafts = new Set<ControlDraft>();
provide(controlDraftKey, drafts);
watch(resetVersion, () => drafts.forEach((draft) => draft.reset()), { flush: 'post' });
const id = useId();
const element = ref<HTMLElement>();
const editors = {
    input: SysUiInput,
    textarea: SysUiTextarea,
    select: SysUiSelect,
    number: SysUiNumberInput,
    date: SysUiDatePicker,
    checkbox: SysUiCheckbox,
    switch: SysUiSwitch,
    treeSelect: SysUiTreeSelect,
    cascader: SysUiCascader,
};
let unregister: (() => void) | undefined;
let key: string;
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
            unregister = form.register(field, () => {
                for (const draft of drafts) {
                    const message = draft.error();
                    if (message) {
                        return message;
                    }
                }
            });
            targets.set(key, () => element.value?.querySelector<HTMLElement>(`[id="${id}"]`)?.focus());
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
function updateValue(next: unknown) {
    form.change(props.path, next);
}
const control = computed(() => {
    const { value, disabled, readonly, issues } = state.value;
    return {
        id,
        modelValue: value as any,
        disabled,
        readonly,
        'aria-required': required.value || undefined,
        'aria-labelledby': `${id}-label`,
        'aria-invalid': issues.length ? true : undefined,
        'aria-describedby':
            [props.hint ? `${id}-hint` : '', issues.length ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
        'onUpdate:modelValue': updateValue,
        onBlur: () => {
            if (!form.submitting) {
                void form.validate([props.path], 'blur');
            }
        },
    };
});
const editorProps = computed(() => {
    const editor = props.editor ?? { kind: 'input' };
    const { kind, ...attrs } = editor;
    if (kind === 'select' || kind === 'cascader' || kind === 'treeSelect') {
        return {
            ...attrs,
            options: state.value.options ?? editor.options ?? [],
            ...(kind === 'select' ? { loading: state.value.loading } : {}),
        };
    }
    return attrs;
});
</script>

<template>
    <div v-if="state.visible" ref="element" class="sys-ui-form-item" :style="{ '--form-span': span }">
        <label :id="id + '-label'" :for="id">{{ label }}<span v-if="required" aria-hidden="true"> *</span></label>
        <div class="body">
            <slot :control="control" :model="state.model" :errors="state.issues">
                <component
                    :is="editors[editor?.kind ?? 'input']"
                    v-if="editor?.kind !== 'custom'"
                    v-bind="{ ...editorProps, ...control }"
                />
            </slot>
            <p v-if="hint" :id="id + '-hint'">{{ hint }}</p>
            <p v-if="state.loading" role="status">{{ t('ui.loading') }}</p>
            <sys-ui-button v-if="state.failed" variant="text" size="sm" @click="form.retry(path)">{{
                t('ui.form.retry')
            }}</sys-ui-button>
            <div :id="id + '-error'" class="error" :role="state.issues.length ? 'alert' : undefined">
                <p v-for="(issue, index) in state.issues" :key="index">{{ issue.message }}</p>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@container (width > 480px) {
    .sys-ui-form[data-label='left'] .sys-ui-form-item {
        grid-template-columns: minmax(5em, 26%) minmax(0, 1fr);
        align-items: baseline;
    }
}

@container (width <= 480px) {
    .sys-ui-form-item {
        --form-span-mobile: 1;
    }
}

.sys-ui-form-item {
    display: grid;
    grid-column: span var(--form-span-mobile, var(--form-span));
    gap: 7px;
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: var(--m-font-md);
}

label {
    font-weight: 550;
}

.body {
    min-width: 0;
}

/* 为首行校验信息留位，避免失焦时把指针下的提交按钮推开。 */
.error {
    min-height: calc(1.6em + 4px);
    padding-top: 4px;
    font-size: var(--m-font-sm);
    line-height: 1.6;
}

.error p {
    margin: 0;
}

p {
    margin-top: 5px;
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}

label span,
.error p {
    color: var(--m-negative);
}
</style>
