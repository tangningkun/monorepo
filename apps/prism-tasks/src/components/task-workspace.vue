<script setup lang="ts">
import { computed, reactive, ref, shallowRef, useId, watch } from 'vue';
import { useMicro } from '@prism/micro';
import { taskPriorities, taskStage, taskStages, type Task, type TaskPriority, type TaskStage } from '@prism/mock';
import {
    SysUiButton,
    SysUiConfirmDialog,
    SysUiDatePicker,
    SysUiDialog,
    SysUiEmpty,
    SysUiIcon,
    SysUiInput,
    SysUiSelect,
    useI18n,
    useLocalizedTitle,
    type DateValue,
} from '@prism/ui';
import { editTitle, filterTasks, type TaskFilter } from '../model';
import { useTaskCommands, type TaskDetails } from '../task-commands';

const props = defineProps<{ board?: boolean }>();
const { host } = useMicro();
const { t } = useI18n();
const label = useLocalizedTitle();
const { tasks, today, completed, can, add, update, remove } = useTaskCommands(resetInteraction);
const defaults: TaskFilter = { search: '', stage: 'all', priority: 'all', due: 'all' };
const filter = reactive({ ...defaults });
const results = computed(() => filterTasks(tasks.value, filter, today.value));
const emit = defineEmits<{ results: [items: Task[]] }>();
watch(results, (items) => emit('results', items));
const quickTitle = ref('');
const editing = shallowRef<Task>();
const editorOpen = ref(false);
const formId = useId();
let originalTitle = '';
const title = ref('');
const priority = ref<TaskPriority>('normal');
const stage = ref<TaskStage>('todo');
const dueDate = ref<DateValue>(null);
const pending = shallowRef<Task[]>([]);
const confirmOpen = ref(false);

function option(value: string, key = value) {
    return { value, label: t(`tasks.${key}`) };
}
const priorities = computed(() => taskPriorities.map((value) => option(value)));
const stages = computed(() => taskStages.map((value) => option(value)));
const dueOptions = computed(() => [
    option('all', 'allDates'),
    ...['overdue', 'today', 'upcoming', 'undated'].map((value) => option(value)),
]);

function reset() {
    Object.assign(filter, defaults);
}
function resetInteraction() {
    editorOpen.value = false;
    confirmOpen.value = false;
    editing.value = undefined;
    pending.value = [];
    quickTitle.value = '';
    title.value = '';
}
function create(draft: TaskDetails, initialStage?: TaskStage) {
    if (!add(draft, initialStage)) {
        return false;
    }
    quickTitle.value = '';
    reset();
    host?.notify(t('tasks.added'));
    return true;
}
function quickAdd() {
    const text = quickTitle.value.trim();
    if (text) {
        create({ title: text, priority: 'normal' });
    }
}
function edit(task?: Task) {
    if (!can(task ? 'edit' : 'create')) {
        return;
    }
    editing.value = task;
    originalTitle = task ? label(task) : quickTitle.value;
    title.value = originalTitle;
    priority.value = task?.priority ?? 'normal';
    stage.value = task ? taskStage(task) : 'todo';
    dueDate.value = task?.dueDate ?? null;
    editorOpen.value = true;
}
function save() {
    if (!editorOpen.value || !title.value.trim()) {
        return;
    }
    const task = editing.value;
    const fields = {
        priority: priority.value,
        dueDate: typeof dueDate.value === 'string' ? dueDate.value : undefined,
    };
    const saved = task
        ? update(task.id, { ...editTitle(task, originalTitle, title.value), ...fields }, stage.value)
        : create({ title: title.value.trim(), ...fields }, stage.value);
    if (saved) {
        editorOpen.value = false;
    }
}
function askRemove(ids: number[]) {
    if (!can('remove')) {
        return;
    }
    const selected = new Set(ids);
    pending.value = results.value.filter((task) => selected.has(task.id));
    confirmOpen.value = pending.value.length > 0;
}
function confirmRemove() {
    if (confirmOpen.value) {
        remove(pending.value.map((task) => task.id));
    }
}
</script>

<template>
    <div class="tasks-workspace">
        <section class="m-card tasks-panel">
            <header class="m-panel-heading">
                <h1 class="m-title">
                    <sys-ui-icon :name="props.board ? 'dashboard' : 'tasks'" size="xl" />{{
                        t(board ? 'tasks.board' : 'tasks.list')
                    }}
                </h1>
                <div class="tasks-progress">
                    <span>{{ t('tasks.completed', { done: completed, total: tasks.length }) }}</span>
                    <progress :max="tasks.length || 1" :value="completed" :aria-label="t('tasks.progress')"></progress>
                </div>
            </header>
            <form v-if="can('create')" class="tasks-quick" @submit.prevent="quickAdd">
                <sys-ui-input
                    v-model="quickTitle"
                    :max-length="100"
                    :placeholder="t('tasks.placeholder')"
                    :aria-label="t('tasks.newTask')"
                    clearable
                />
                <sys-ui-button native-type="submit" variant="primary" :disabled="!quickTitle.trim()"
                    ><sys-ui-icon name="plus" size="sm" />{{ t('tasks.add') }}</sys-ui-button
                >
                <sys-ui-button @click="edit()">{{ t('tasks.more') }}</sys-ui-button>
            </form>
            <div class="tasks-filters">
                <sys-ui-input
                    v-model="filter.search"
                    clearable
                    type="search"
                    :placeholder="t('tasks.search')"
                    :aria-label="t('tasks.search')"
                >
                    <template #prefix><sys-ui-icon name="search" size="sm" /></template>
                </sys-ui-input>
                <sys-ui-select
                    v-if="!board"
                    v-model="filter.stage"
                    :aria-label="t('tasks.stage')"
                    :searchable="false"
                    :options="[option('all', 'allStages'), ...stages]"
                />
                <sys-ui-select
                    v-model="filter.priority"
                    :aria-label="t('tasks.priority')"
                    :searchable="false"
                    :options="[option('all', 'allPriorities'), ...priorities]"
                />
                <sys-ui-select
                    v-model="filter.due"
                    :aria-label="t('tasks.due')"
                    :searchable="false"
                    :options="dueOptions"
                />
                <sys-ui-button variant="text" @click="reset">{{ t('tasks.reset') }}</sys-ui-button>
            </div>
        </section>
        <sys-ui-empty
            v-if="!board && !results.length"
            class="m-card"
            :description="t(tasks.length ? 'tasks.noMatches' : can('create') ? 'tasks.empty' : 'tasks.columnEmpty')"
        />
        <slot v-else :items="results" :edit="edit" :ask-remove="askRemove" />
        <small>{{ t(host ? 'tasks.session' : 'tasks.standalone') }}</small>
        <sys-ui-dialog
            v-if="can(editing ? 'edit' : 'create')"
            v-model:open="editorOpen"
            :title="t(editing ? 'tasks.edit' : 'tasks.newTask')"
        >
            <form :id="formId" class="tasks-editor" @submit.prevent="save">
                <div>
                    {{ t('tasks.name')
                    }}<sys-ui-input
                        v-model="title"
                        :aria-label="t('tasks.name')"
                        :max-length="100"
                        autofocus
                        required
                    />
                </div>
                <div>
                    {{ t('tasks.priority')
                    }}<sys-ui-select
                        v-model="priority"
                        :aria-label="t('tasks.priority')"
                        :searchable="false"
                        :options="priorities"
                    />
                </div>
                <div v-if="can('move')">
                    {{ t('tasks.stage')
                    }}<sys-ui-select
                        v-model="stage"
                        :aria-label="t('tasks.stage')"
                        :searchable="false"
                        :options="stages"
                    />
                </div>
                <div>
                    {{ t('tasks.due')
                    }}<sys-ui-date-picker
                        v-model="dueDate"
                        clearable
                        :aria-label="t('tasks.due')"
                        :placeholder="t('tasks.undated')"
                    />
                </div>
            </form>
            <template #footer>
                <sys-ui-button @click="editorOpen = false">{{ t('ui.cancel') }}</sys-ui-button>
                <sys-ui-button :form="formId" native-type="submit" variant="primary" :disabled="!title.trim()">{{
                    t('tasks.save')
                }}</sys-ui-button>
            </template>
        </sys-ui-dialog>
        <sys-ui-confirm-dialog
            v-if="can('remove')"
            v-model:open="confirmOpen"
            :title="t('tasks.delete')"
            :confirm-text="t('tasks.delete')"
            :message="
                pending.length === 1
                    ? t('tasks.confirmRemove', { title: label(pending[0]) })
                    : t('tasks.confirmMany', { count: pending.length })
            "
            @confirm="confirmRemove"
        />
    </div>
</template>
