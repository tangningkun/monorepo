<script setup lang="ts">
import { useI18n, useOptionLabel } from '../i18n';
import { computed, nextTick, ref, useId, watch } from 'vue';
import type { ControlEvents, ControlProps, Option, OptionKey } from '../core/types';
import { filterOptions } from '../core/options';
import { useControlModel } from '../foundation/model';
import { useFloatingPanel } from '../foundation/panel';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
type Selection = OptionKey | OptionKey[] | null;
defineOptions({ inheritAttrs: false });
const props = withDefaults(
    defineProps<
        ControlProps<Selection> & {
            options: readonly Option[];
            multiple?: boolean;
            searchable?: boolean;
            loading?: boolean;
            placeholder?: string;
        }
    >(),
    { searchable: true },
);
const emit = defineEmits<
    ControlEvents<Selection> & {
        search: [text: string];
        'open-change': [visible: boolean];
        clear: [];
    }
>();
const { value: selectedValue, commit } = useControlModel<Selection>(props, props.multiple ? [] : null, emit);
const selectedKeys = computed(() =>
    Array.isArray(selectedValue.value)
        ? selectedValue.value
        : selectedValue.value === null
          ? []
          : [selectedValue.value],
);
const getOptionLabel = useOptionLabel();
const selectedLabel = computed(() =>
    selectedKeys.value
        .map((key) =>
            getOptionLabel(
                props.options.find((option) => option.value === key),
                key,
            ),
        )
        .join(t('ui.select.separator')),
);
const listboxId = useId();
const inputRef = ref<HTMLInputElement>();
const searchQuery = ref('');
const activeIndex = ref(-1);
const filteredOptions = computed(() => filterOptions(props.options, searchQuery.value));
watch(
    () => props.searchable,
    () => closePanel(),
);
const {
    open: isPanelOpen,
    anchor: anchorRef,
    panel: panelRef,
    show: openPanel,
    close: closePanel,
    toggle: togglePanel,
} = useFloatingPanel(
    () => !!(props.disabled || props.readonly),
    (isOpen) => {
        searchQuery.value = '';
        highlightSelectedOption();
        emit('open-change', isOpen);
    },
);

function highlightSelectedOption() {
    const index = filteredOptions.value.findIndex(
        (option) => !option.disabled && selectedKeys.value.includes(option.value),
    );
    activeIndex.value = index >= 0 ? index : filteredOptions.value.findIndex((option) => !option.disabled);
}
watch(filteredOptions, highlightSelectedOption);
watch(
    [activeIndex, isPanelOpen, () => props.loading],
    () => {
        if (isPanelOpen.value) {
            panelRef.value?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
        }
    },
    { flush: 'post' },
);
function selectOption(option: Option) {
    if (option.disabled || props.loading) {
        return;
    }
    const key = option.value;
    if (props.multiple) {
        commit(
            selectedKeys.value.includes(key)
                ? selectedKeys.value.filter((selectedKey) => selectedKey !== key)
                : [...selectedKeys.value, key],
        );
        searchQuery.value = '';
        focus();
    } else {
        commit(key);
        closePanel(true);
    }
}
function canSearch(event: Event) {
    return props.searchable && !props.readonly && !props.disabled && !('isComposing' in event && event.isComposing);
}
function handleSearchStart(event: Event) {
    // 选中或按 Escape 后焦点可能仍在输入框内，新输入应替换展示标签，不影响正在组词的文本。
    if (!isPanelOpen.value && canSearch(event)) {
        inputRef.value?.select();
    }
}
function handleSearchInput(event: Event) {
    if (!canSearch(event)) {
        return;
    }
    const text = (event.target as HTMLInputElement).value;
    openPanel();
    if (searchQuery.value !== text) {
        searchQuery.value = text;
        emit('search', text);
    }
}
function handleKeydown(event: KeyboardEvent) {
    if (event.isComposing || props.readonly) {
        return;
    }
    const key = event.key;
    if (key === 'Enter' || (key === ' ' && !props.searchable)) {
        event.preventDefault();
        if (!isPanelOpen.value) {
            openPanel();
        } else if (activeIndex.value !== -1) {
            selectOption(filteredOptions.value[activeIndex.value]);
        }
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        if (!isPanelOpen.value) {
            openPanel();
            return;
        }
        const count = filteredOptions.value.length;
        const step = key === 'ArrowDown' ? 1 : -1;
        for (let offset = 1; offset <= count; offset++) {
            const index = (activeIndex.value + step * offset + count) % count;
            if (!filteredOptions.value[index].disabled) {
                activeIndex.value = index;
                break;
            }
        }
    } else if (key === 'Tab') {
        closePanel();
    }
}
function focus() {
    inputRef.value?.focus();
}
function handleToggleClick() {
    focus();
    togglePanel();
}
function clearSearch() {
    searchQuery.value = '';
    emit('search', '');
    focus();
}
function clearSelection() {
    commit(props.multiple ? [] : null);
    searchQuery.value = '';
    emit('clear');
    nextTick(focus);
}
defineExpose({ focus });
</script>

<template>
    <div ref="anchorRef" class="sys-ui-field" :data-size="size" :data-disabled="disabled">
        <sys-ui-icon v-if="searchable && isPanelOpen" name="search" size="sm" />
        <input
            v-bind="$attrs"
            ref="inputRef"
            role="combobox"
            autocomplete="off"
            :aria-expanded="isPanelOpen"
            :aria-controls="isPanelOpen ? listboxId : undefined"
            :aria-readonly="readonly"
            :aria-autocomplete="searchable ? 'list' : 'none'"
            :aria-activedescendant="
                isPanelOpen && activeIndex >= 0 && !loading ? `${listboxId}-${activeIndex}` : undefined
            "
            :readonly="readonly || !searchable"
            :disabled="disabled"
            :value="isPanelOpen && searchable ? searchQuery : selectedLabel"
            :placeholder="
                isPanelOpen && searchable
                    ? t('ui.select.search')
                    : (placeholder ?? t(searchable && !readonly ? 'ui.select.searchOrChoose' : 'ui.select.placeholder'))
            "
            @focusin="searchable && inputRef?.select()"
            @click="searchable ? openPanel() : togglePanel()"
            @keydown="handleKeydown"
            @beforeinput="handleSearchStart"
            @compositionstart="handleSearchStart"
            @input="handleSearchInput"
            @compositionend="handleSearchInput"
            @focus="emit('focus', $event)"
            @blur="emit('blur', $event)"
        />
        <button
            v-if="searchable && searchQuery"
            class="sys-ui-clear"
            type="button"
            :aria-label="t('ui.select.clearSearch')"
            @mousedown.prevent
            @click="clearSearch"
        >
            <sys-ui-icon name="close" size="xs" />
        </button>
        <button
            v-else-if="clearable && selectedKeys.length && !disabled && !readonly"
            class="sys-ui-clear"
            type="button"
            :aria-label="t('ui.select.clear')"
            @mousedown.prevent
            @click="clearSelection"
        >
            <sys-ui-icon name="close" size="xs" />
        </button>
        <button
            type="button"
            class="sys-ui-clear"
            :disabled="disabled || readonly"
            tabindex="-1"
            :aria-label="t('ui.select.expand')"
            @mousedown.prevent
            @click="handleToggleClick"
        >
            <sys-ui-icon name="down" size="sm" />
        </button>
        <div
            v-if="isPanelOpen"
            :id="listboxId"
            ref="panelRef"
            class="sys-ui-panel"
            role="listbox"
            :aria-multiselectable="multiple"
            :aria-busy="loading"
            @mousedown.prevent
        >
            <div v-if="loading" role="status">{{ t('ui.loading') }}</div>
            <div v-else-if="!filteredOptions.length" role="status">
                <slot name="empty">{{ t('ui.select.noMatches') }}</slot>
            </div>
            <template v-else>
                <div
                    v-for="(option, index) in filteredOptions"
                    :id="`${listboxId}-${index}`"
                    :key="option.value"
                    role="option"
                    :aria-disabled="!!option.disabled"
                    :aria-selected="selectedKeys.includes(option.value)"
                    :data-active="index === activeIndex"
                    @mousemove="!option.disabled && (activeIndex = index)"
                    @click="selectOption(option)"
                >
                    <slot
                        name="option"
                        :option="option"
                        :label="getOptionLabel(option)"
                        :selected="selectedKeys.includes(option.value)"
                        >{{ getOptionLabel(option) }}</slot
                    >
                    <sys-ui-icon v-if="selectedKeys.includes(option.value)" name="check" size="sm" />
                </div>
            </template>
        </div>
    </div>
</template>

<style scoped lang="scss">
input[readonly]:not([aria-readonly='true']) {
    cursor: pointer;
}

.sys-ui-panel {
    width: max-content;

    > div {
        padding: 7px 10px;
        border-radius: var(--m-radius-sm);
        overflow-wrap: anywhere;
    }
}

[role='option'] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    cursor: pointer;

    &[aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
    }

    &[data-active='true'] {
        background: var(--m-hover);
    }

    &[aria-selected='true'] {
        color: var(--m-primary);
        font-weight: var(--m-weight-semibold);
    }
}
</style>
