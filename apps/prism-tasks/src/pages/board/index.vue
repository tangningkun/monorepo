<script setup lang="ts">
import { onDeactivated, ref } from 'vue';
import AEmpty from 'ant-design-vue/es/empty';
import { taskStage, taskStages, type Task, type TaskStage } from '@prism/domain';
import { useI18n } from '@prism/ui';
import TaskWorkspace from '@/components/task-workspace.vue';
import TaskItem from '@/components/task-item.vue';
import { useTaskCommands } from '@/composables/use-task-commands';

const { t } = useI18n();
const { can, move } = useTaskCommands(resetDrag);
const dragging = ref<number>();
const target = ref<TaskStage>();
/** 按固定阶段分组可见任务，保留空列供拖放。 */
function columns(items: Task[]) {
    return taskStages.map((stage) => ({ stage, tasks: items.filter((item) => taskStage(item) === stage) }));
}
/** 拖动开始时只传递任务 ID；没有移动权限或拖放通道时阻止拖动。 */
function start(event: DragEvent, task: Task) {
    if (!can('move') || !event.dataTransfer) {
        event.preventDefault();
        return;
    }
    dragging.value = task.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(task.id));
}
/** 拖放结束或页面停用时清除拖动编号和高亮列。 */
function resetDrag() {
    dragging.value = undefined;
    target.value = undefined;
}
/** 只提交当前拖动的任务，提交后移除拖放反馈。 */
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
        <div class="tasks-board grid grid-cols-3 gap-[12px]">
            <small v-if="can('move')" class="col-span-full">{{ t('tasks.boardHint') }}</small>
            <section
                v-for="column in columns(items)"
                :key="column.stage"
                class="task-column"
                :data-stage="column.stage"
                :class="{ target: target === column.stage }"
                @dragover.prevent="dragging !== undefined && (target = column.stage)"
                @drop.prevent="drop(column.stage)"
            >
                <h2 class="m-title flex min-w-0 items-center gap-[10px]">
                    {{ t(`tasks.${column.stage}`) }}<span class="ml-auto">{{ column.tasks.length }}</span>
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
                <a-empty
                    v-if="!column.tasks.length"
                    :image="AEmpty.PRESENTED_IMAGE_SIMPLE"
                    :description="t('tasks.columnEmpty')"
                />
            </section>
        </div>
    </task-workspace>
</template>

<style scoped lang="scss">
.task-column {
    --stage-color: var(--m-muted);

    padding: 12px;
    border-radius: var(--m-radius);
    background: color-mix(in srgb, var(--stage-color) 5%, var(--m-bg));
    border: 1px dashed var(--m-outline);

    &[data-stage='doing'] {
        --stage-color: var(--m-primary);
    }

    &[data-stage='done'] {
        --stage-color: var(--m-teal);
    }

    &.target {
        background: var(--m-soft);
        border-color: var(--m-primary);
    }

    h2 {
        font-size: var(--m-font-lg);
        margin: 4px;
    }

    h2::before {
        content: '';
        background: var(--stage-color);
        border-radius: 50%;
        width: 9px;
        height: 9px;
    }

    article {
        margin-top: 12px;
        padding: 14px;

        &[draggable='true'] {
            cursor: grab;
        }
    }

    .dragging {
        opacity: 0.5;
    }

    .task-item {
        flex-direction: column;
        align-items: stretch;
    }

    :deep(.task-actions) {
        justify-content: space-between;
        padding-top: 8px;
        border-top: 1px solid var(--m-line);
    }
}

@media (width <= 1080px) {
    .tasks-board {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
