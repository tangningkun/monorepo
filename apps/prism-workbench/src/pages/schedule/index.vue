<script setup lang="ts">
import { computed, nextTick, onDeactivated, ref, shallowRef, watch } from 'vue';
import AAlert from 'ant-design-vue/es/alert';
import AInput from 'ant-design-vue/es/input';
import ADatePicker from 'ant-design-vue/es/date-picker';
import AEmpty from 'ant-design-vue/es/empty';
import AModal from 'ant-design-vue/es/modal';
import AButton from 'ant-design-vue/es/button';
import { taskActions, usePermission } from '@prism/auth';
import type { Task } from '@prism/domain';
import { useTaskSession } from '@prism/domain/vue';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import { monthWeeks, moveDay } from '@prism/utils';
import AgendaItem from '@/components/agenda-item.vue';
import { buildSchedule, periods, type Period } from './model';

const { t, locale } = useI18n();
const label = useLocalizedTitle();
const { tasks, today, add, update, failure, retryLoad, clearSaveFailure } = useTaskSession();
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

/** 选中日历日并退出跨日分组，恢复按天查看。 */
function selectDay(day: string) {
    selected.value = day;
    period.value = undefined;
}
/** 用方向键逐日或逐周、翻页键逐月移动，重绘后聚焦新日期。 */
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
/** 仅在可创建且标题非空时把任务排到选中日，保存成功后清空输入。 */
function plan() {
    if (!canCreate.value || !title.value.trim()) {
        return;
    }
    const id = add({ title: title.value.trim(), dueDate: selected.value, done: false, priority: 'normal' });
    if (id !== undefined) {
        title.value = '';
    }
}
const editing = shallowRef<Task>();
const due = ref<string>();
const open = ref(false);
watch(open, clearSaveFailure);
onDeactivated(() => {
    clearSaveFailure();
    open.value = false;
});
watch(
    [() => snapshot.value?.user.id, canCreate, canEdit],
    () => {
        title.value = '';
        open.value = false;
        editing.value = undefined;
        due.value = undefined;
    },
    { flush: 'sync' },
);
/** 通过权限检查后将当前截止日复制到改期草稿，确认前不修改任务。 */
function edit(task: Task) {
    if (!canEdit.value) {
        return;
    }
    editing.value = task;
    due.value = task.dueDate;
    open.value = true;
}
/** 改期后定位到新日期；清空截止日则切换到未排期列表。 */
function save() {
    if (!canEdit.value || !open.value || !editing.value) {
        return;
    }
    const dueDate = typeof due.value === 'string' ? due.value : undefined;
    if (!update(editing.value.id, { dueDate })) {
        return;
    }
    if (dueDate) {
        selectDay(dueDate);
    } else {
        period.value = 'undated';
    }
    open.value = false;
}
</script>

<template>
    <a-alert v-if="failure === 'load'" type="error" show-icon :message="t('schedule.loadFailed')">
        <template #action>
            <a-button size="small" @click="retryLoad">{{ t('schedule.retry') }}</a-button>
        </template>
    </a-alert>
    <div v-else class="schedule grid items-start gap-(--m-gap)">
        <h1 class="m-title col-span-full">{{ t('schedule.title') }}</h1>
        <div class="periods col-span-full grid grid-cols-4 gap-(--m-gap)">
            <a-button
                v-for="key in periods"
                :key="key"
                type="text"
                class="m-card"
                :aria-pressed="period === key"
                :class="key"
                @click="period = period === key ? undefined : key"
            >
                {{ t(`schedule.${key}`) }}<strong>{{ schedule.periods[key].length }}</strong>
            </a-button>
        </div>
        <section class="m-card">
            <header class="m-panel-heading">
                <h2 class="m-title" aria-live="polite">{{ monthLabel }}</h2>
                <div class="steps flex items-center gap-[6px]">
                    <a-button
                        type="text"
                        class="m-icon-button previous"
                        :aria-label="t('ui.date.previous')"
                        :disabled="month === '0001-01'"
                        @click="selectDay(moveDay(selected, -1, 'month'))"
                    >
                        <prism-icon name="right" size="sm" />
                    </a-button>
                    <a-button size="small" @click="selectDay(today)">{{ t('schedule.backToday') }}</a-button>
                    <a-button
                        type="text"
                        class="m-icon-button"
                        :aria-label="t('ui.date.next')"
                        :disabled="month === '9999-12'"
                        @click="selectDay(moveDay(selected, 1, 'month'))"
                    >
                        <prism-icon name="right" size="sm" />
                    </a-button>
                </div>
            </header>
            <div ref="calendar" class="calendar grid grid-cols-7 text-center" @keydown="navigate">
                <span v-for="day in weekdays" :key="day">{{ day }}</span>
                <template v-for="(cell, index) in cells" :key="index">
                    <a-button
                        v-if="cell"
                        type="text"
                        :class="{ outside: !cell.date.startsWith(month), high: cell.high, overdue: cell.overdue }"
                        :aria-label="t('schedule.dateTasks', { date: cell.date, count: cell.count })"
                        :aria-current="cell.date === today ? 'date' : undefined"
                        :aria-pressed="!period && selected === cell.date"
                        :tabindex="selected === cell.date ? 0 : -1"
                        @click="selectDay(cell.date)"
                    >
                        {{ Number(cell.date.slice(8)) }}
                        <small v-if="cell.count">{{ cell.count }}</small>
                    </a-button>
                    <span v-else />
                </template>
            </div>
            <small>{{ t('schedule.legend') }}</small>
        </section>
        <section class="m-card agenda">
            <a-alert v-if="failure === 'save' && !open" type="error" show-icon :message="t('schedule.saveFailed')" />
            <header class="m-panel-heading" aria-live="polite">
                <h2 class="m-title">{{ period ? t(`schedule.${period}`) : selected }}</h2>
                <span>{{ t('schedule.count', { count: items.length }) }}</span>
            </header>
            <form v-if="!period && canCreate" class="flex items-center gap-[6px]" @submit.prevent="plan">
                <a-input
                    v-model:value="title"
                    :maxlength="100"
                    :placeholder="t('schedule.placeholder', { date: selected })"
                    :aria-label="t('schedule.placeholder', { date: selected })"
                    allow-clear
                />
                <a-button html-type="submit" type="primary" :disabled="!title.trim()">{{ t('schedule.add') }}</a-button>
            </form>
            <a-button v-else-if="period" type="text" @click="period = undefined"
                >{{ t('schedule.selected') }} · {{ selected }}</a-button
            >
            <agenda-item v-for="task in items" :key="task.id" :task="task">
                <a-button
                    v-if="canEdit"
                    type="text"
                    class="m-icon-button"
                    :aria-label="t('schedule.move', { title: label(task) })"
                    :title="t('schedule.due')"
                    @click="edit(task)"
                >
                    <prism-icon name="calendar" size="sm" />
                </a-button>
            </agenda-item>
            <a-empty v-if="!items.length" :description="t('schedule.noTasks')" />
        </section>
        <a-modal
            v-if="canEdit"
            v-model:open="open"
            centered
            destroy-on-close
            :width="480"
            :title="t('schedule.due')"
            :ok-text="t('schedule.save')"
            :cancel-text="t('ui.cancel')"
            @ok="save"
        >
            <a-alert v-if="failure === 'save'" type="error" show-icon :message="t('schedule.saveFailed')" />
            <p v-if="editing">{{ label(editing) }}</p>
            <a-date-picker
                v-model:value="due"
                class="w-full"
                value-format="YYYY-MM-DD"
                allow-clear
                :aria-label="t('schedule.due')"
                :placeholder="t('schedule.undated')"
            />
        </a-modal>
    </div>
</template>

<style scoped lang="scss">
.schedule {
    grid-template-columns: minmax(0, 1.5fr) minmax(310px, 1fr);
}

.periods .m-card.ant-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    height: auto;
    white-space: normal;
    font: inherit;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius);
    background: var(--m-surface);
    padding-inline: clamp(16px, 1.6vw, 24px);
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
    gap: 5px;
}

.calendar > span,
.agenda header span,
small {
    color: var(--m-secondary);
    font-size: var(--m-font-sm);
}

.calendar .ant-btn {
    height: auto;
    font: inherit;
    color: inherit;
    padding: 0;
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

.schedule .ant-btn[aria-pressed='true'],
.schedule .ant-btn[aria-pressed]:is(:hover, :active) {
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

form .ant-input-affix-wrapper {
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

    .periods .m-card.ant-btn {
        padding: 10px;
    }
}
</style>
