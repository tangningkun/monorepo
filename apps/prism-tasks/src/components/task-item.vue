<script setup lang="ts">
import { computed } from 'vue';
import { dueStatus, taskStage, taskStages, type Task, type TaskStage } from '@prism/mock';
import { SysUiButton, SysUiIcon, SysUiTag, useI18n, useLocalizedTitle } from '@prism/ui';
import { useTaskCommands } from '../task-commands';

const props = defineProps<{ task: Task }>();
const emit = defineEmits<{ edit: [task: Task]; remove: [ids: number[]] }>();
const { t } = useI18n();
const label = useLocalizedTitle();
const { can, move, today } = useTaskCommands();
const due = computed(() => dueStatus(props.task, today.value));
const title = computed(() => label(props.task));
const tones = { high: 'danger', normal: 'primary', low: 'neutral' } as const;
function changeStage(event: Event) {
    move([props.task.id], (event.target as HTMLSelectElement).value as TaskStage);
}
</script>

<template>
    <div class="task-item">
        <div class="task-content">
            <button
                v-if="can('move')"
                type="button"
                class="task-check"
                :aria-label="t(task.done ? 'tasks.reopen' : 'tasks.complete', { title })"
                :aria-pressed="task.done"
                @click="move([task.id], task.done ? 'todo' : 'done')"
            >
                <sys-ui-icon v-if="task.done" name="check" size="xs" />
            </button>
            <div>
                <button
                    v-if="can('edit')"
                    type="button"
                    class="task-title"
                    :class="{ done: task.done }"
                    :aria-label="t('tasks.editTitle', { title })"
                    @click="emit('edit', task)"
                >
                    {{ title }}
                </button>
                <span v-else class="task-title" :class="{ done: task.done }">{{ title }}</span>
                <div class="task-meta">
                    <sys-ui-tag size="sm" :tone="tones[task.priority]">{{ t(`tasks.${task.priority}`) }}</sys-ui-tag>
                    <span v-if="!can('move')">{{ t(`tasks.${taskStage(task)}`) }}</span>
                    <time v-if="task.dueDate" :datetime="task.dueDate" :class="due">
                        <sys-ui-icon name="calendar" size="xs" />{{ task.dueDate }}
                        <span v-if="due === 'overdue' || due === 'today'">{{ t(`tasks.${due}`) }}</span>
                    </time>
                    <span v-else>{{ t('tasks.undated') }}</span>
                </div>
            </div>
        </div>
        <div v-if="can('move') || can('edit') || can('remove')" class="task-actions">
            <select
                v-if="can('move')"
                class="m-input"
                :value="taskStage(task)"
                :aria-label="t('tasks.move', { title })"
                @change="changeStage"
            >
                <option v-for="status in taskStages" :key="status" :value="status">{{ t(`tasks.${status}`) }}</option>
            </select>
            <sys-ui-button v-if="can('edit')" size="sm" variant="text" @click="emit('edit', task)">{{
                t('tasks.edit')
            }}</sys-ui-button>
            <button
                v-if="can('remove')"
                type="button"
                class="m-icon-button"
                :aria-label="t('tasks.remove', { title })"
                :title="t('tasks.delete')"
                @click="emit('remove', [task.id])"
            >
                <sys-ui-icon name="trash" size="sm" />
            </button>
        </div>
    </div>
</template>
