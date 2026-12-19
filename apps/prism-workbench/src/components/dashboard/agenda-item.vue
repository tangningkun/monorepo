<script setup lang="ts">
import { computed } from 'vue';
import { taskActions, usePermission } from '@prism/auth';
import { dueStatus, type Task } from '@prism/mock';
import { useTaskSession } from '@prism/mock/task-session';
import { SysUiCheckbox, SysUiTag, useI18n, useLocalizedTitle } from '@prism/ui';

const props = defineProps<{ task: Task }>();
const { today, move } = useTaskSession();
const { hasPermission } = usePermission();
const canMove = computed(() => hasPermission(taskActions.move));
function setDone(done: boolean) {
    if (canMove.value) {
        move([props.task.id], done ? 'done' : 'todo');
    }
}
const { t } = useI18n();
const label = useLocalizedTitle();
const status = computed(() => dueStatus(props.task, today.value));
const tones = { high: 'danger', normal: 'primary', low: 'neutral' } as const;
</script>

<template>
    <div class="agenda-item">
        <div>
            <sys-ui-checkbox v-if="canMove" :model-value="task.done" @update:model-value="setDone">
                <span :class="{ done: task.done }">{{ label(task) }}</span>
            </sys-ui-checkbox>
            <span v-else :class="{ done: task.done }">{{ label(task) }}</span>
            <div v-if="!task.done" class="details">
                <sys-ui-tag size="sm" :tone="tones[task.priority]">{{ t(`schedule.${task.priority}`) }}</sys-ui-tag>
                <span v-if="task.inProgress">{{ t('schedule.doing') }}</span>
                <time v-if="task.dueDate" :datetime="task.dueDate" :class="status">
                    {{ status === 'today' ? t('schedule.today') : task.dueDate }}
                    {{ status === 'overdue' ? t('schedule.overdue') : '' }}
                </time>
                <span v-else>{{ t('schedule.undated') }}</span>
            </div>
        </div>
        <slot />
    </div>
</template>

<style scoped lang="scss">
.agenda-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 7px 2px;
}

.agenda-item + .agenda-item {
    border-top: 1px solid var(--m-line);
}

.details {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 5px 8px;
    color: var(--m-secondary);
    font-size: var(--m-font-xs);
}

.sys-ui-checkbox + .details {
    margin-left: calc(1.18em + 10px);
}

.overdue {
    color: var(--m-negative);
}

.today {
    color: var(--m-orange);
}

.done {
    color: var(--m-muted);
    text-decoration: line-through;
}
</style>
