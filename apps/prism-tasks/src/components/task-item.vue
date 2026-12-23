<script setup lang="ts">
import { computed } from 'vue';
import ASelect from 'ant-design-vue/es/select';
import ATag from 'ant-design-vue/es/tag';
import AButton from 'ant-design-vue/es/button';
import { dueStatus, taskStage, taskStages, type Task } from '@prism/domain';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';
import { useTaskCommands } from '@/composables/use-task-commands';

const props = defineProps<{ task: Task }>();
const emit = defineEmits<{ edit: [task: Task]; remove: [ids: number[]] }>();
const { t } = useI18n();
const label = useLocalizedTitle();
const { can, move, today } = useTaskCommands();
const due = computed(() => dueStatus(props.task, today.value));
const title = computed(() => label(props.task));
const tones = { high: 'var(--m-negative)', normal: 'var(--m-primary)', low: 'var(--m-secondary)' } as const;
const stages = computed(() => taskStages.map((value) => ({ value, label: t(`tasks.${value}`) })));
/** 将选择器回传的值与允许的阶段比对，只提交有效的单任务移动命令。 */
function changeStage(value: unknown) {
    const stage = taskStages.find((stage) => stage === value);
    if (stage) {
        move([props.task.id], stage);
    }
}
</script>

<template>
    <div class="task-item flex min-w-0 items-center gap-[10px] flex-1 justify-between">
        <div class="task-content flex min-w-0 items-start gap-[10px]">
            <a-button
                v-if="can('move')"
                type="text"
                class="task-check"
                :aria-label="t(task.done ? 'tasks.reopen' : 'tasks.complete', { title })"
                :aria-pressed="task.done"
                @click="move([task.id], task.done ? 'todo' : 'done')"
            >
                <prism-icon v-if="task.done" name="check" size="xs" />
            </a-button>
            <div class="min-w-0">
                <a-button
                    v-if="can('edit')"
                    type="text"
                    class="task-title"
                    :class="{ done: task.done }"
                    :aria-label="t('tasks.editTitle', { title })"
                    @click="emit('edit', task)"
                >
                    {{ title }}
                </a-button>
                <span v-else class="task-title" :class="{ done: task.done }">{{ title }}</span>
                <div class="task-meta flex min-w-0 flex-wrap items-center text-(--m-secondary)">
                    <a-tag
                        :bordered="false"
                        class="me-0!"
                        :style="{
                            color: tones[task.priority],
                            background: 'color-mix(in srgb, currentColor 10%, var(--m-surface))',
                        }"
                        >{{ t(`tasks.${task.priority}`) }}</a-tag
                    >
                    <span v-if="!can('move')">{{ t(`tasks.${taskStage(task)}`) }}</span>
                    <time
                        v-if="task.dueDate"
                        class="flex min-w-0 flex-wrap items-center"
                        :datetime="task.dueDate"
                        :class="due"
                    >
                        <prism-icon name="calendar" size="xs" />{{ task.dueDate }}
                        <span v-if="due === 'overdue' || due === 'today'">{{ t(`tasks.${due}`) }}</span>
                    </time>
                    <span v-else>{{ t('tasks.undated') }}</span>
                </div>
            </div>
        </div>
        <div
            v-if="can('move') || can('edit') || can('remove')"
            class="task-actions flex min-w-0 max-w-full flex-none flex-wrap items-center"
        >
            <a-select
                v-if="can('move')"
                size="small"
                :options="stages"
                :value="taskStage(task)"
                :aria-label="t('tasks.move', { title })"
                @update:value="changeStage"
            />
            <a-button v-if="can('edit')" size="small" type="text" @click="emit('edit', task)">{{
                t('tasks.edit')
            }}</a-button>
            <a-button
                v-if="can('remove')"
                type="text"
                class="m-icon-button"
                :aria-label="t('tasks.remove', { title })"
                :title="t('tasks.delete')"
                @click="emit('remove', [task.id])"
            >
                <prism-icon name="trash" size="sm" />
            </a-button>
        </div>
    </div>
</template>

<style scoped lang="scss">
.task-item .task-title.ant-btn:hover {
    color: var(--m-primary);
}

.task-item .task-check.ant-btn {
    padding: 0;
    background: transparent;
    display: grid;
    place-items: center;
    flex: none;
    width: 20px;
    height: 20px;
    margin-top: 2px;
    border-radius: 50%;
    border: 1.5px solid var(--m-muted);
    color: var(--m-teal);

    &[aria-pressed='true'],
    &:is(:hover, :active) {
        color: var(--m-teal);
        background: color-mix(in srgb, var(--m-teal) 12%, transparent);
        border-color: currentcolor;
    }
}

.task-item .task-title.ant-btn {
    height: auto;
    padding: 0;
    border: 0;
    background: transparent;
    white-space: normal;
    font-size: inherit;
    line-height: inherit;
    color: inherit;

    > :deep(span) {
        display: inline;
    }
}

.task-item .task-title {
    text-align: left;
    font-weight: var(--m-weight-semibold);
    overflow-wrap: anywhere;

    &.done {
        text-decoration: line-through;
        color: var(--m-muted);
    }
}

.task-meta {
    gap: 5px 10px;
    margin-top: 6px;
    font-size: var(--m-font-xs);

    time {
        gap: 4px;
    }

    .today {
        color: var(--m-orange);
    }

    .overdue {
        color: var(--m-negative);
    }
}

.task-actions {
    gap: 4px;
    font-size: var(--m-font-sm);

    .ant-select {
        width: min(9em, 100%);
    }

    .ant-btn.m-icon-button {
        padding: 0;
        color: var(--m-secondary);
    }

    .m-icon-button:hover:not(:disabled) {
        background: var(--m-hover);
        color: var(--m-negative);
    }
}
</style>
