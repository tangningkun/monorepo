<script setup lang="ts">
import { computed } from 'vue';
import ACheckbox from 'ant-design-vue/es/checkbox';
import ATag from 'ant-design-vue/es/tag';
import { taskActions, usePermission } from '@prism/auth';
import { dueStatus, type Task } from '@prism/domain';
import { useTaskSession } from '@prism/domain/vue';
import { useI18n, useLocalizedTitle } from '@prism/ui';

const props = defineProps<{ task: Task }>();
const { today, move } = useTaskSession();
const { hasPermission } = usePermission();
const canMove = computed(() => hasPermission(taskActions.move));
/** 有移动权限时将勾选状态映射为完成或待办，不直接修改传入任务。 */
function setDone(done: boolean) {
    if (canMove.value) {
        move([props.task.id], done ? 'done' : 'todo');
    }
}
const { t } = useI18n();
const label = useLocalizedTitle();
const status = computed(() => dueStatus(props.task, today.value));
const tones = { high: 'var(--m-negative)', normal: 'var(--m-primary)', low: 'var(--m-secondary)' } as const;
</script>

<template>
    <div class="agenda-item">
        <div>
            <a-checkbox v-if="canMove" :checked="task.done" @update:checked="setDone">
                <span :class="{ done: task.done }">{{ label(task) }}</span>
            </a-checkbox>
            <span v-else :class="{ done: task.done }">{{ label(task) }}</span>
            <div v-if="!task.done" class="details">
                <a-tag
                    :bordered="false"
                    class="me-0!"
                    :style="{
                        color: tones[task.priority],
                        background: 'color-mix(in srgb, currentColor 10%, var(--m-surface))',
                    }"
                    >{{ t(`schedule.${task.priority}`) }}</a-tag
                >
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

.ant-checkbox-wrapper + .details {
    margin-left: 24px;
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
