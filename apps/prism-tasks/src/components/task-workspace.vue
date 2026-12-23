<script lang="ts">
/** 在模块作用域加载日期控件，避免生产 CSS 预加载监听器通过闭包保留首次编辑的任务页。 */
function loadDatePicker() {
    return import('ant-design-vue/es/date-picker');
}
</script>

<script setup lang="ts">
import { computed, onDeactivated, reactive, ref, shallowRef, useId, watch } from 'vue';
import AAlert from 'ant-design-vue/es/alert';
import AButton from 'ant-design-vue/es/button';
import AInput from 'ant-design-vue/es/input';
import ASelect from 'ant-design-vue/es/select';
import AEmpty from 'ant-design-vue/es/empty';
import AModal from 'ant-design-vue/es/modal';
import AProgress from 'ant-design-vue/es/progress';
import { useMicro } from '@prism/micro';
import { taskPriorities, taskStage, taskStages, type Task, type TaskPriority, type TaskStage } from '@prism/domain';
import { defineAsyncView, PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import { editTitle, filterTasks, type TaskFilter } from '@/features/tasks/model';
import { useTaskCommands } from '@/composables/use-task-commands';
import type { TaskDetails } from '@/features/tasks/commands';

const aDatePicker = defineAsyncView(loadDatePicker);
const props = defineProps<{ board?: boolean }>();
const { host } = useMicro();
const { t } = useI18n();
const label = useLocalizedTitle();
const { tasks, today, completed, failure, retryLoad, clearSaveFailure, can, add, update, remove } =
    useTaskCommands(resetInteraction);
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
const dueDate = ref<string>();
const pending = shallowRef<Task[]>([]);
const confirmOpen = ref(false);
watch([editorOpen, confirmOpen], clearSaveFailure);

/** 保留筛选键并按当前语言生成标签，允许显示键与业务值不同。 */
function option(value: string, key = value) {
    return { value, label: t(`tasks.${key}`) };
}
const priorities = computed(() => taskPriorities.map((value) => option(value)));
const stages = computed(() => taskStages.map((value) => option(value)));
const dueOptions = computed(() => [
    option('all', 'allDates'),
    ...['overdue', 'today', 'upcoming', 'undated'].map((value) => option(value)),
]);

/** 恢复默认筛选条件，不修改共享任务列表。 */
function reset() {
    Object.assign(filter, defaults);
}
/** 账号或权限变化时关闭编辑和删除弹窗并清空未提交输入。 */
function resetInteraction() {
    editorOpen.value = false;
    confirmOpen.value = false;
    editing.value = undefined;
    pending.value = [];
    quickTitle.value = '';
    title.value = '';
}
onDeactivated(() => {
    clearSaveFailure();
    editorOpen.value = false;
    confirmOpen.value = false;
});
/** 仅在新增命令成功时重置筛选和快速输入，并通知宿主。 */
function create(draft: TaskDetails, initialStage?: TaskStage) {
    if (!add(draft, initialStage)) {
        return false;
    }
    quickTitle.value = '';
    reset();
    host?.notify(t('tasks.added'));
    return true;
}
/** 忽略空白标题，按普通优先级创建待办任务。 */
function quickAdd() {
    const text = quickTitle.value.trim();
    if (text) {
        create({ title: text, priority: 'normal' });
    }
}
/** 按权限准备编辑草稿，未传任务时从快速输入框初始化新任务。 */
function edit(task?: Task) {
    if (!can(task ? 'edit' : 'create')) {
        return;
    }
    editing.value = task;
    originalTitle = task ? label(task) : quickTitle.value;
    title.value = originalTitle;
    priority.value = task?.priority ?? 'normal';
    stage.value = task ? taskStage(task) : 'todo';
    dueDate.value = task?.dueDate;
    editorOpen.value = true;
}
/** 提交新建或编辑命令，未修改标题时保留译名，仅在成功后关闭编辑器。 */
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
/** 确认前取选中编号与可见项的交集，没有目标时不弹框。 */
function askRemove(ids: number[]) {
    if (!can('remove')) {
        return;
    }
    const selected = new Set(ids);
    pending.value = results.value.filter((task) => selected.has(task.id));
    confirmOpen.value = pending.value.length > 0;
}
/** 只删除本次确认框列出的任务，忽略对话框关闭后的重复确认。 */
function confirmRemove() {
    if (confirmOpen.value && remove(pending.value.map((task) => task.id))) {
        confirmOpen.value = false;
    }
}
</script>

<template>
    <a-alert v-if="failure === 'load'" type="error" show-icon :message="t('tasks.loadFailed')">
        <template #action>
            <a-button size="small" @click="retryLoad">{{ t('tasks.retry') }}</a-button>
        </template>
    </a-alert>
    <div v-else class="tasks-workspace">
        <section class="m-card tasks-panel">
            <header class="m-panel-heading">
                <h1 class="m-title flex min-w-0 items-center gap-[10px]">
                    <prism-icon :name="props.board ? 'dashboard' : 'tasks'" size="xl" />{{
                        t(board ? 'tasks.board' : 'tasks.list')
                    }}
                </h1>
                <div
                    class="tasks-progress flex min-w-0 items-center gap-[10px] flex-wrap text-(--m-secondary) text-(length:--m-font-sm)"
                >
                    <span>{{ t('tasks.completed', { done: completed, total: tasks.length }) }}</span>
                    <a-progress
                        :percent="(completed / (tasks.length || 1)) * 100"
                        :show-info="false"
                        :stroke-width="10"
                        stroke-color="var(--m-primary)"
                        role="progressbar"
                        :aria-valuenow="completed"
                        :aria-valuemax="tasks.length || 1"
                        :aria-label="t('tasks.progress')"
                    />
                </div>
            </header>
            <form
                v-if="can('create')"
                class="tasks-quick flex min-w-0 items-center gap-[10px] flex-wrap"
                @submit.prevent="quickAdd"
            >
                <a-input
                    v-model:value="quickTitle"
                    :maxlength="100"
                    :placeholder="t('tasks.placeholder')"
                    :aria-label="t('tasks.newTask')"
                    allow-clear
                />
                <a-button html-type="submit" type="primary" :disabled="!quickTitle.trim()"
                    ><template #icon><prism-icon name="plus" size="sm" /></template>{{ t('tasks.add') }}</a-button
                >
                <a-button @click="edit()">{{ t('tasks.more') }}</a-button>
            </form>
            <div class="tasks-filters flex min-w-0 items-center gap-[10px] flex-wrap">
                <a-input
                    v-model:value="filter.search"
                    allow-clear
                    type="search"
                    :placeholder="t('tasks.search')"
                    :aria-label="t('tasks.search')"
                >
                    <template #prefix><prism-icon name="search" size="sm" /></template>
                </a-input>
                <a-select
                    v-if="!board"
                    v-model:value="filter.stage"
                    :aria-label="t('tasks.stage')"
                    :options="[option('all', 'allStages'), ...stages]"
                />
                <a-select
                    v-model:value="filter.priority"
                    :aria-label="t('tasks.priority')"
                    :options="[option('all', 'allPriorities'), ...priorities]"
                />
                <a-select v-model:value="filter.due" :aria-label="t('tasks.due')" :options="dueOptions" />
                <a-button type="text" @click="reset">{{ t('tasks.reset') }}</a-button>
            </div>
        </section>
        <a-alert
            v-if="failure === 'save' && !editorOpen && !confirmOpen"
            type="error"
            show-icon
            :message="t('tasks.saveFailed')"
        />
        <a-empty
            v-if="!board && !results.length"
            class="m-card"
            :description="t(tasks.length ? 'tasks.noMatches' : can('create') ? 'tasks.empty' : 'tasks.columnEmpty')"
        />
        <slot v-else :items="results" :edit="edit" :ask-remove="askRemove" />
        <small class="text-(--m-secondary) text-(length:--m-font-sm)">{{
            t(host ? 'tasks.session' : 'tasks.standalone')
        }}</small>
        <a-modal
            v-if="can(editing ? 'edit' : 'create')"
            v-model:open="editorOpen"
            centered
            destroy-on-close
            :width="480"
            :title="t(editing ? 'tasks.edit' : 'tasks.newTask')"
        >
            <form :id="formId" class="tasks-editor" @submit.prevent="save">
                <a-alert v-if="failure === 'save'" type="error" show-icon :message="t('tasks.saveFailed')" />
                <div>
                    {{ t('tasks.name')
                    }}<a-input
                        v-model:value="title"
                        :aria-label="t('tasks.name')"
                        :maxlength="100"
                        autofocus
                        required
                    />
                </div>
                <div>
                    {{ t('tasks.priority')
                    }}<a-select v-model:value="priority" :aria-label="t('tasks.priority')" :options="priorities" />
                </div>
                <div v-if="can('move')">
                    {{ t('tasks.stage')
                    }}<a-select v-model:value="stage" :aria-label="t('tasks.stage')" :options="stages" />
                </div>
                <div>
                    {{ t('tasks.due')
                    }}<a-date-picker
                        v-model:value="dueDate"
                        value-format="YYYY-MM-DD"
                        allow-clear
                        :aria-label="t('tasks.due')"
                        :placeholder="t('tasks.undated')"
                    />
                </div>
            </form>
            <template #footer>
                <a-button @click="editorOpen = false">{{ t('ui.cancel') }}</a-button>
                <a-button :form="formId" html-type="submit" type="primary" :disabled="!title.trim()">{{
                    t('tasks.save')
                }}</a-button>
            </template>
        </a-modal>
        <a-modal
            v-if="can('remove')"
            v-model:open="confirmOpen"
            centered
            destroy-on-close
            :width="416"
            :title="t('tasks.delete')"
        >
            <template #footer>
                <a-button autofocus @click="confirmOpen = false">{{ t('ui.cancel') }}</a-button>
                <a-button type="primary" danger @click="confirmRemove">{{ t('tasks.delete') }}</a-button>
            </template>
            <div class="flex items-start gap-3 wrap-anywhere">
                <prism-icon name="info" size="xl" class="text-(--m-orange)" />
                {{
                    pending.length === 1
                        ? t('tasks.confirmRemove', { title: label(pending[0]) })
                        : t('tasks.confirmMany', { count: pending.length })
                }}
            </div>
            <a-alert v-if="failure === 'save'" type="error" show-icon :message="t('tasks.saveFailed')" />
        </a-modal>
    </div>
</template>

<style scoped lang="scss">
.tasks-workspace,
.tasks-editor,
.tasks-editor > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--m-gap);
    overflow-wrap: anywhere;
}

.tasks-editor > div {
    gap: 5px;
}

.tasks-panel h1 .m-icon {
    color: var(--m-primary);
}

.tasks-panel .ant-progress {
    margin: 0;
    width: min(10rem, 100%);
}

.tasks-quick {
    margin: var(--m-gap) 0 12px;
}

.tasks-quick > .ant-input-affix-wrapper,
.tasks-filters > .ant-input-affix-wrapper {
    flex: 2 1 200px;
}

.tasks-filters > .ant-select {
    flex: 1 1 134px;
}

@media (width <= 760px) {
    .tasks-quick > .ant-input-affix-wrapper,
    .tasks-filters > .ant-input-affix-wrapper {
        flex-basis: 100%;
    }

    .tasks-quick > button,
    .tasks-filters > button {
        flex: 1;
    }
}
</style>
