<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useI18n } from '../i18n';
import type { ControlProps, ControlEvents } from '../core/types';
import { useControlModel } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';
defineOptions({ inheritAttrs: false });
const { t } = useI18n();
const props = withDefaults(
    defineProps<
        ControlProps<string> & {
            rows?: number;
            maxLength?: number;
            placeholder?: string;
            showCount?: boolean;
        }
    >(),
    { rows: 4 },
);
const emit = defineEmits<ControlEvents<string> & { input: [value: string]; clear: [] }>();
const { value, commit } = useControlModel(props, '', emit);
const area = ref<HTMLTextAreaElement>();
let composing = false;
let pending: string | undefined;
function update(next: string) {
    if (composing || pending === next) {
        return;
    }
    pending = next;
    if (commit(next)) {
        emit('input', next);
    }
    nextTick(() => {
        pending = undefined;
        if (area.value && !composing && area.value.value !== value.value) {
            area.value.value = value.value;
        }
    });
}
function end() {
    if (!composing) {
        return;
    }
    composing = false;
    update(area.value!.value);
}
function input(event: Event) {
    if (!(event as InputEvent).isComposing) {
        update(area.value!.value);
    }
}
function focus() {
    area.value?.focus();
}
function clear() {
    update('');
    emit('clear');
    focus();
}
defineExpose({ focus });
</script>

<template>
    <div class="sys-ui-field sys-ui-textarea" :data-size="size" :data-disabled="disabled">
        <textarea
            v-bind="$attrs"
            ref="area"
            :value="value"
            :rows="rows"
            :maxlength="maxLength"
            :placeholder="placeholder"
            :disabled="disabled"
            :readonly="readonly"
            @compositionstart="composing = true"
            @compositionend="end"
            @input="input"
            @focus="emit('focus', $event)"
            @blur="
                end();
                emit('blur', $event);
            "
        />
        <div v-if="showCount || clearable" class="meta">
            <button
                v-if="clearable && value && !disabled && !readonly"
                class="sys-ui-clear"
                type="button"
                :aria-label="t('ui.clearInput')"
                @mousedown.prevent
                @click="clear"
            >
                <sys-ui-icon name="close" size="sm" />
            </button>
            <span v-if="showCount"
                >{{ value.length }}<template v-if="maxLength != null"> / {{ maxLength }}</template></span
            >
        </div>
    </div>
</template>

<style scoped lang="scss">
.sys-ui-textarea {
    display: block;
    height: auto;
    width: 100%;
    padding-block: 8px;
}

textarea {
    display: block;
    resize: vertical;
    width: 100%;
    min-height: var(--sys-ui-height);
    font: inherit;
    line-height: 1.6;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    padding: 0;

    &::placeholder {
        color: var(--m-muted);
    }
}

.meta {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    font-size: var(--m-font-xs);
    color: var(--m-muted);
    font-variant-numeric: tabular-nums;
}
</style>
