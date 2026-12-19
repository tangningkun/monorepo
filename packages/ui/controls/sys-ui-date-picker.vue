<script setup lang="ts">
import { useI18n } from '../i18n';
import { computed, nextTick, ref, useId, watch } from 'vue';
import {
    clampDay,
    dateLimits,
    isCalendarDay,
    localDay,
    monthWeeks,
    moveDay,
    pickDate,
    type DateValue,
} from '../core/calendar';
import type { ControlEvents, ControlProps } from '../core/types';
import { useControlModel } from '../foundation/model';
import { useFloatingPanel } from '../foundation/panel';
import SysUiIcon from '../sys-ui-icon.vue';

const { t, locale } = useI18n();
defineOptions({ inheritAttrs: false });
const props = withDefaults(
    defineProps<ControlProps<DateValue> & { range?: boolean; min?: string; max?: string; placeholder?: string }>(),
    { size: 'md' },
);
const emit = defineEmits<ControlEvents<DateValue> & { clear: []; 'open-change': [visible: boolean] }>();
const { value: selectedDate, commit } = useControlModel<DateValue>(props, null, emit);
const {
    open: isPanelOpen,
    panel: panelRef,
    anchor: anchorRef,
    show: openPanel,
    close: closePanel,
    toggle: togglePanel,
} = useFloatingPanel(
    () => !!(props.disabled || props.readonly),
    (isOpen) => emit('open-change', isOpen),
);
const inputRef = ref<HTMLInputElement>();
const panelId = useId();
const fieldLabel = computed(() => t(props.range ? 'ui.date.range' : 'ui.date.single'));
const displayText = computed(() =>
    Array.isArray(selectedDate.value)
        ? t('ui.date.interval', { from: selectedDate.value[0], to: selectedDate.value[1] })
        : (selectedDate.value ?? ''),
);
const dateBounds = computed(() => dateLimits(props.min, props.max));
const today = ref(localDay(new Date()));
const cursorDate = ref(today.value);
const currentMonth = computed(() => cursorDate.value.slice(0, 7));
// 公历网格从周一开始。以 UTC 解释日期，不让本地时差改变月份和星期。
const monthLabel = computed(() =>
    new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(
        new Date(`${currentMonth.value}-01T00:00:00Z`),
    ),
);
const weekdays = computed(() => {
    const shortFormatter = new Intl.DateTimeFormat(locale.value, {
        weekday: locale.value === 'en' ? 'short' : 'narrow',
        timeZone: 'UTC',
    });
    const longFormatter = new Intl.DateTimeFormat(locale.value, { weekday: 'long', timeZone: 'UTC' });
    return Array.from({ length: 7 }, (_, index) => {
        const day = Date.UTC(2024, 0, 1 + index);
        return { label: shortFormatter.format(day), full: longFormatter.format(day) };
    });
});
const rangeStart = ref<string | null>(null);
const calendarWeeks = computed(() => {
    const selection = rangeStart.value ?? selectedDate.value;
    const [from, to] = Array.isArray(selection) ? selection : [selection, selection];
    return monthWeeks(cursorDate.value).map((week) =>
        week.map((date) => {
            if (!date) {
                return null;
            }
            return {
                date,
                day: Number(date.slice(8)),
                today: date === today.value,
                outside: !date.startsWith(currentMonth.value),
                disabled: date < dateBounds.value.min || date > dateBounds.value.max,
                selected: date === from || date === to,
                inRange: from !== null && to !== null && date > from && date < to,
            };
        }),
    );
});

function focus() {
    inputRef.value?.focus();
}
defineExpose({ focus });

let isFocused = false;
function handleFocus(event: FocusEvent) {
    if (!isFocused) {
        isFocused = true;
        emit('focus', event);
    }
}
function handleBlur(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && anchorRef.value?.contains(event.relatedTarget)) {
        return;
    }
    // 关闭弹层时等公共层还原焦点，控件内部切换焦点不触发表单失焦校验。
    nextTick(() => {
        const root = anchorRef.value;
        if (root && isFocused && !root.contains(root.ownerDocument.activeElement)) {
            isFocused = false;
            emit('blur', event);
        }
    });
}
function handleFieldClick() {
    focus();
    togglePanel();
}
function handleArrowKey() {
    if (isPanelOpen.value) {
        focusCursorDate();
    } else {
        openPanel();
    }
}
function focusCursorDate() {
    nextTick(() => {
        const day = panelRef.value?.querySelector<HTMLButtonElement>('table button[tabindex="0"]');
        (day ?? panelRef.value)?.focus();
    });
}
// 只监听已提交的日期，语言切换不能丢弃正在选择的起点。
watch(
    [
        isPanelOpen,
        () => (Array.isArray(selectedDate.value) ? selectedDate.value.join('/') : selectedDate.value),
        dateBounds,
        () => props.range,
    ],
    ([isOpen]) => {
        rangeStart.value = null;
        if (isOpen) {
            today.value = localDay(new Date());
            const firstDate = Array.isArray(selectedDate.value) ? selectedDate.value[0] : selectedDate.value;
            cursorDate.value = clampDay(isCalendarDay(firstDate) ? firstDate : today.value, dateBounds.value);
            focusCursorDate();
        }
    },
);
function moveCursor(amount: number, unit: 'day' | 'month' = 'day') {
    cursorDate.value = moveDay(cursorDate.value, amount, unit, dateBounds.value);
    focusCursorDate();
}
function selectDate(date: string) {
    if (!isPanelOpen.value || props.disabled || props.readonly) {
        return;
    }
    const choice = pickDate(date, !!props.range, rangeStart.value, dateBounds.value);
    if (!choice) {
        return;
    }
    if ('start' in choice) {
        rangeStart.value = choice.start;
        cursorDate.value = choice.start;
        focusCursorDate();
        return;
    }
    const next = choice.value;
    const current = selectedDate.value;
    if (!Array.isArray(next) || !Array.isArray(current) || next[0] !== current[0] || next[1] !== current[1]) {
        commit(next);
    }
    closePanel(true);
}
function clearDate() {
    if (commit(null)) {
        emit('clear');
        closePanel();
        focus();
    }
}
</script>

<template>
    <div
        ref="anchorRef"
        class="sys-ui-field"
        :data-size="size"
        :data-disabled="disabled"
        @focusin="handleFocus"
        @focusout="handleBlur"
        @mousedown.self.prevent
        @click.self="handleFieldClick"
    >
        <sys-ui-icon class="calendar-icon" name="calendar" />
        <input
            ref="inputRef"
            :aria-label="$attrs.id ? undefined : fieldLabel"
            v-bind="$attrs"
            type="text"
            readonly
            role="combobox"
            aria-haspopup="dialog"
            :aria-expanded="isPanelOpen"
            :aria-controls="isPanelOpen ? panelId : undefined"
            :aria-readonly="readonly"
            :disabled="disabled"
            :value="displayText"
            :placeholder="placeholder ?? fieldLabel"
            @click="togglePanel"
            @keydown.enter.prevent="togglePanel"
            @keydown.space.prevent="togglePanel"
            @keydown.down.prevent="handleArrowKey"
            @keydown.up.prevent="handleArrowKey"
        />
        <button
            v-if="clearable && selectedDate !== null && !disabled && !readonly"
            class="sys-ui-clear"
            type="button"
            :aria-label="t('ui.date.clear')"
            @mousedown.prevent
            @click="clearDate"
        >
            <sys-ui-icon name="close" size="sm" />
        </button>
        <div
            v-if="isPanelOpen"
            :id="panelId"
            ref="panelRef"
            class="sys-ui-panel"
            role="dialog"
            :aria-label="fieldLabel"
            tabindex="-1"
        >
            <div v-if="dateBounds.min > dateBounds.max" role="status">{{ t('ui.date.empty') }}</div>
            <template v-else>
                <div class="month">
                    <button
                        type="button"
                        :aria-label="t('ui.date.previous')"
                        :disabled="currentMonth === dateBounds.min.slice(0, 7)"
                        @click="moveCursor(-1, 'month')"
                    >
                        <sys-ui-icon class="previous" name="right" />
                    </button>
                    <strong :id="`${panelId}-month`" aria-live="polite">
                        {{ monthLabel }}
                    </strong>
                    <button
                        type="button"
                        :aria-label="t('ui.date.next')"
                        :disabled="currentMonth === dateBounds.max.slice(0, 7)"
                        @click="moveCursor(1, 'month')"
                    >
                        <sys-ui-icon name="right" />
                    </button>
                </div>
                <table
                    role="grid"
                    :aria-labelledby="`${panelId}-month`"
                    :aria-multiselectable="range"
                    @keydown.left.stop.prevent="moveCursor(-1)"
                    @keydown.right.stop.prevent="moveCursor(1)"
                    @keydown.up.stop.prevent="moveCursor(-7)"
                    @keydown.down.stop.prevent="moveCursor(7)"
                    @keydown.page-up.stop.prevent="moveCursor(-1, 'month')"
                    @keydown.page-down.stop.prevent="moveCursor(1, 'month')"
                >
                    <thead>
                        <tr>
                            <th v-for="weekday in weekdays" :key="weekday.full" scope="col" :aria-label="weekday.full">
                                {{ weekday.label }}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="(week, row) in calendarWeeks" :key="row">
                            <td
                                v-for="(cell, column) in week"
                                :key="column"
                                :aria-selected="cell?.selected || cell?.inRange"
                            >
                                <button
                                    v-if="cell"
                                    type="button"
                                    :class="{ outside: cell.outside, selected: cell.selected, between: cell.inRange }"
                                    :aria-label="cell.date"
                                    :aria-current="cell.today ? 'date' : undefined"
                                    :disabled="cell.disabled"
                                    :tabindex="cell.date === cursorDate ? 0 : -1"
                                    @click="selectDate(cell.date)"
                                >
                                    <slot name="day" v-bind="cell">{{ cell.day }}</slot>
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
                <div v-if="range" class="status" role="status">
                    {{ rangeStart ? t('ui.date.end', { start: rangeStart }) : t('ui.date.start') }}
                </div>
                <slot
                    name="footer"
                    :start="rangeStart"
                    :today="today"
                    :select="selectDate"
                    :close="() => closePanel(true)"
                />
            </template>
        </div>
    </div>
</template>

<style scoped lang="scss">
.calendar-icon {
    color: var(--m-secondary);
    pointer-events: none;
}

input:not(:disabled, [aria-readonly='true']) {
    cursor: pointer;
}

.sys-ui-panel {
    width: max(300px, 21em);
    padding: 10px;
    font-variant-numeric: tabular-nums;
}

.month {
    display: flex;
    align-items: center;
    justify-content: space-between;

    button {
        width: 32px;
    }
}

.previous {
    transform: rotate(180deg);
}

table {
    width: 100%;
    table-layout: fixed;
    border-spacing: 0 2px;
}

th,
.status {
    padding: 4px 0;
    text-align: center;
    color: var(--m-secondary);
    font-size: var(--m-font-sm);
    font-weight: var(--m-weight-medium);
}

td {
    padding: 0;
}

.month button,
td button {
    display: grid;
    place-items: center;
    min-height: var(--m-hit-size);
    border-radius: var(--m-radius-sm);

    &:hover:not(:disabled) {
        background: var(--m-hover);
    }

    &:focus-visible {
        outline: 2px solid currentcolor;
        outline-offset: -3px;
    }
}

td button {
    width: 100%;

    &.outside {
        color: var(--m-muted);
    }

    &[aria-current='date'] {
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    &.between {
        border-radius: 0;
        background: var(--m-soft);
    }

    &.selected,
    &.selected:hover:not(:disabled) {
        font-weight: var(--m-weight-bold);
        color: var(--m-surface);
        background: var(--m-primary);
    }
}
</style>
