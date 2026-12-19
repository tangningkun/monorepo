<script setup lang="ts">
import { onDeactivated, ref } from 'vue';
import { taskStage, taskStages, type Task, type TaskStage } from '@prism/mock';
import { SysUiEmpty, useI18n } from '@prism/ui';
import TaskWorkspace from './components/task-workspace.vue';
import TaskItem from './components/task-item.vue';
import { useTaskCommands } from './task-commands';

const { t } = useI18n();
const { can, move } = useTaskCommands(resetDrag);
const dragging = ref<number>();
const target = ref<TaskStage>();
function columns(items: Task[]) {
    return taskStages.map((stage) => ({ stage, tasks: items.filter((item) => taskStage(item) === stage) }));
}
function start(event: DragEvent, task: Task) {
    if (!can('move') || !event.dataTransfer) {
        event.preventDefault();
        return;
    }
    dragging.value = task.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(task.id));
}
function resetDrag() {
    dragging.value = undefined;
    target.value = undefined;
}
function drop(stage: TaskStage) {
    if (dragging.value !== undefined) {
        move([dragging.value], stage);
    }
    resetDrag();
}
onDeactivated(resetDrag);
</script>

<template>
    <task-workspace v-slot="{ items, edit, askRemove }" board>
        <div class="tasks-board">
            <small v-if="can('move')">{{ t('tasks.boardHint') }}</small>
            <section
                v-for="column in columns(items)"
                :key="column.stage"
                class="task-column"
                :data-stage="column.stage"
                :class="{ target: target === column.stage }"
                @dragover.prevent="dragging !== undefined && (target = column.stage)"
                @drop.prevent="drop(column.stage)"
            >
                <h2 class="m-title">
                    {{ t(`tasks.${column.stage}`) }}<span>{{ column.tasks.length }}</span>
                </h2>
                <article
                    v-for="task in column.tasks"
                    :key="task.id"
                    :draggable="can('move')"
                    class="m-card"
                    :class="{ dragging: dragging === task.id }"
                    @dragstart="start($event, task)"
                    @dragend="resetDrag"
                >
                    <task-item :task="task" @edit="edit" @remove="askRemove" />
                </article>
                <sys-ui-empty v-if="!column.tasks.length" compact :description="t('tasks.columnEmpty')" />
            </section>
        </div>
    </task-workspace>
</template>
