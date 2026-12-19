<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { taskActions, usePermission } from '@prism/auth';
import type { Task } from '@prism/mock';
import { useTaskSession } from '@prism/mock/task-session';
import {
    SysUiButton,
    SysUiDatePicker,
    SysUiDialog,
    SysUiEmpty,
    SysUiIcon,
    SysUiInput,
    useI18n,
    useLocalizedTitle,
    type DateValue,
} from '@prism/ui';
import { monthWeeks, moveDay } from '@prism/ui/core/calendar';
import AgendaItem from '@/components/dashboard/agenda-item.vue';
import { buildSchedule, periods, type Period } from '@/schedule';

const { t, locale } = useI18n();
const label = useLocalizedTitle();
const { tasks, today, add, update } = useTaskSession();
const { snapshot, hasPermission } = usePermission();
const canCreate = computed(() => hasPermission(taskActions.create));
const canEdit = computed(() => hasPermission(taskActions.edit));
const selected = ref(today.value);
const period = ref<Period>();
const month = computed(() => selected.value.slice(0, 7));
const monthLabel = computed(() =>
    new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(
        new Date(selected.value),
    ),
);
const weekdays = computed(() => {
    const format = new Intl.DateTimeFormat(locale.value, {
        weekday: locale.value === 'en' ? 'short' : 'narrow',
        timeZone: 'UTC',
    });
    return Array.from({ length: 7 }, (_, i) => format.format(Date.UTC(2024, 0, 1 + i)));
});
const schedule = computed(() => buildSchedule(tasks.value, today.value));
const items = computed(() =>
    period.value ? schedule.value.periods[period.value] : (schedule.value.days.get(selected.value) ?? []),
);
const calendar = ref<HTMLElement>();
const cells = computed(() =>
    monthWeeks(selected.value)
        .flat()
        .map((date) => {
            if (!date) {
                return null;
            }
            const tasks = schedule.value.days.get(date) ?? [];
            return {
                date,
                count: tasks.length,
                high: tasks.some((task) => !task.done && task.priority === 'high'),
                overdue: date < today.value && tasks.some((task) => !task.done),
            };
        }),
);

function selectDay(day: string) {
    selected.value = day;
    period.value = undefined;
}
function navigate(event: KeyboardEvent) {
    const steps: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -7,
        ArrowDown: 7,
        PageUp: -1,
        PageDown: 1,
    };
    const step = steps[event.key];
    if (!step) {
        return;
    }
    event.preventDefault();
    selectDay(moveDay(selected.value, step, event.key.startsWith('Page') ? 'month' : 'day'));
    nextTick(() => calendar.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus());
}
const title = ref('');
function plan() {
    if (!canCreate.value || !title.value.trim()) {
        return;
    }
    add({ title: title.value.trim(), dueDate: selected.value, done: false, priority: 'normal' });
    title.value = '';
}
const editing = shallowRef<Task>();
const due = ref<DateValue>(null);
const open = ref(false);
watch(
    [() => snapshot.value?.user.id, canCreate, canEdit],
    () => {
        title.value = '';
        open.value = false;
        editing.value = undefined;
        due.value = null;
    },
    { flush: 'sync' },
);
function edit(task: Task) {
    if (!canEdit.value) {
        return;
    }
    editing.value = task;
    due.value = task.dueDate ?? null;
    open.value = true;
}
function save() {
    if (!canEdit.value || !open.value || !editing.value) {
        return;
    }
    const dueDate = typeof due.value === 'string' ? due.value : undefined;
    update(editing.value.id, { dueDate });
    if (dueDate) {
        selectDay(dueDate);
    } else {
        period.value = 'undated';
    }
    open.value = false;
}
</script>

<template>
    <div class="schedule">
        <h1 class="m-title">{{ t('schedule.title') }}</h1>
        <div class="periods">
            <button
                v-for="key in periods"
                :key="key"
                type="button"
                class="m-card"
                :aria-pressed="period === key"
                :class="key"
                @click="period = period === key ? undefined : key"
            >
                {{ t(`schedule.${key}`) }}<strong>{{ schedule.periods[key].length }}</strong>
            </button>
        </div>
        <section class="m-card">
            <header class="m-panel-heading">
                <h2 class="m-title" aria-live="polite">{{ monthLabel }}</h2>
                <div class="steps">
                    <button
                        type="button"
                        class="m-icon-button previous"
                        :aria-label="t('ui.date.previous')"
                        :disabled="month === '0001-01'"
                        @click="selectDay(moveDay(selected, -1, 'month'))"
                    >
                        <sys-ui-icon name="right" size="sm" />
                    </button>
                    <sys-ui-button size="sm" @click="selectDay(today)">{{ t('schedule.backToday') }}</sys-ui-button>
                    <button
                        type="button"
                        class="m-icon-button"
                        :aria-label="t('ui.date.next')"
                        :disabled="month === '9999-12'"
                        @click="selectDay(moveDay(selected, 1, 'month'))"
                    >
                        <sys-ui-icon name="right" size="sm" />
                    </button>
                </div>
            </header>
            <div ref="calendar" class="calendar" @keydown="navigate">
                <span v-for="day in weekdays" :key="day">{{ day }}</span>
                <template v-for="(cell, index) in cells" :key="index">
                    <button
                        v-if="cell"
                        type="button"
                        :class="{ outside: !cell.date.startsWith(month), high: cell.high, overdue: cell.overdue }"
                        :aria-label="t('schedule.dateTasks', { date: cell.date, count: cell.count })"
                        :aria-current="cell.date === today ? 'date' : undefined"
                        :aria-pressed="!period && selected === cell.date"
                        :tabindex="selected === cell.date ? 0 : -1"
                        @click="selectDay(cell.date)"
                    >
                        {{ Number(cell.date.slice(8)) }}
                        <small v-if="cell.count">{{ cell.count }}</small>
                    </button>
                    <span v-else />
                </template>
            </div>
            <small>{{ t('schedule.legend') }}</small>
        </section>
        <section class="m-card agenda">
            <header class="m-panel-heading" aria-live="polite">
                <h2 class="m-title">{{ period ? t(`schedule.${period}`) : selected }}</h2>
                <span>{{ t('schedule.count', { count: items.length }) }}</span>
            </header>
            <form v-if="!period && canCreate" @submit.prevent="plan">
                <sys-ui-input
                    v-model="title"
                    :max-length="100"
                    :placeholder="t('schedule.placeholder', { date: selected })"
                    :aria-label="t('schedule.placeholder', { date: selected })"
                    clearable
                />
                <sys-ui-button native-type="submit" variant="primary" :disabled="!title.trim()">{{
                    t('schedule.add')
                }}</sys-ui-button>
            </form>
            <sys-ui-button v-else-if="period" variant="text" @click="period = undefined"
                >{{ t('schedule.selected') }} · {{ selected }}</sys-ui-button
            >
            <agenda-item v-for="task in items" :key="task.id" :task="task">
                <button
                    v-if="canEdit"
                    type="button"
                    class="m-icon-button"
                    :aria-label="t('schedule.move', { title: label(task) })"
                    :title="t('schedule.due')"
                    @click="edit(task)"
                >
                    <sys-ui-icon name="calendar" size="sm" />
                </button>
            </agenda-item>
            <sys-ui-empty v-if="!items.length" :description="t('schedule.noTasks')" />
        </section>
        <sys-ui-dialog v-if="canEdit" v-model:open="open" :title="t('schedule.due')">
            <p v-if="editing">{{ label(editing) }}</p>
            <sys-ui-date-picker
                v-model="due"
                clearable
                :aria-label="t('schedule.due')"
                :placeholder="t('schedule.undated')"
            />
            <template #footer>
                <sys-ui-button @click="open = false">{{ t('ui.cancel') }}</sys-ui-button>
                <sys-ui-button variant="primary" @click="save">{{ t('schedule.save') }}</sys-ui-button>
            </template>
        </sys-ui-dialog>
    </div>
</template>

<style scoped lang="scss">
.schedule,
.periods,
.calendar {
    display: grid;
    gap: var(--m-gap);
}

.schedule {
    grid-template-columns: minmax(0, 1.5fr) minmax(310px, 1fr);
    align-items: start;
}

h1,
.periods {
    grid-column: 1 / -1;
}

.periods {
    grid-template-columns: repeat(4, minmax(0, 1fr));
}

.periods button,
.steps,
form {
    display: flex;
    align-items: center;
    gap: 6px;
}

.periods button {
    justify-content: space-between;
    padding-block: 12px;
    text-align: left;
    color: var(--m-secondary);
}

strong {
    font-size: var(--m-font-xl);
    color: var(--m-primary);
}

.overdue strong,
.overdue small {
    color: var(--m-negative);
}

.previous {
    transform: rotate(180deg);
}

.calendar {
    margin: 14px 0;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 5px;
    text-align: center;
}

.calendar span,
.agenda header span,
small {
    color: var(--m-secondary);
    font-size: var(--m-font-sm);
}

.calendar button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: clamp(54px, 5vw, 76px);
    border-radius: var(--m-radius-md);
    border: 1px solid var(--m-line);
    font-variant-numeric: tabular-nums;
}

.calendar .outside {
    color: var(--m-muted);
}

.calendar small {
    font-size: var(--m-font-xs);
    font-weight: var(--m-weight-semibold);
}

.high small::before {
    content: '';
    display: inline-block;
    vertical-align: middle;
    margin-right: 3px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--m-negative);
}

.calendar [aria-current='date'] {
    font-weight: var(--m-weight-bold);
    color: var(--m-primary);
    border-color: var(--m-primary);
}

button[aria-pressed='true'],
button[aria-pressed]:hover {
    background: var(--m-soft);
    border-color: var(--m-primary);
    color: var(--m-primary);
}

.agenda header {
    margin-bottom: 14px;
}

form {
    margin-bottom: 8px;
}

form .sys-ui-field {
    flex: 1;
    min-width: 0;
}

@media (width <= 980px) {
    .schedule {
        grid-template-columns: minmax(0, 1fr);
    }
}

@media (width <= 620px) {
    .periods {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .calendar {
        gap: 3px;
    }

    .periods button {
        padding: 10px;
    }
}
</style>
