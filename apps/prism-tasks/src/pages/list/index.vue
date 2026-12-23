<script setup lang="ts">
import { computed, ref } from 'vue';
import AButton from 'ant-design-vue/es/button';
import ACheckbox from 'ant-design-vue/es/checkbox';
import { useI18n, useLocalizedTitle } from '@prism/ui';
import TaskWorkspace from '@/components/task-workspace.vue';
import TaskItem from '@/components/task-item.vue';
import { visibleSelection } from '@/features/tasks/model';
import { useTaskCommands } from '@/composables/use-task-commands';

const { t } = useI18n();
const label = useLocalizedTitle();
const selected = ref<number[]>([]);
const { can, move } = useTaskCommands(() => {
    selected.value = [];
});
const canSelect = computed(() => can('move') || can('remove'));
/** 批量完成可见选中项；仅命令成功后清除选择。 */
function finishSelected() {
    if (move(selected.value, 'done')) {
        selected.value = [];
    }
}
</script>

<template>
    <task-workspace v-slot="{ items, edit, askRemove }" @results="selected = visibleSelection($event, selected)">
        <section class="m-card tasks-list">
            <div v-if="canSelect" class="tasks-batch flex min-w-0 items-center gap-[10px] flex-wrap">
                <a-checkbox
                    :checked="selected.length === items.length"
                    :indeterminate="selected.length > 0 && selected.length < items.length"
                    @update:checked="selected = $event ? items.map((item) => item.id) : []"
                >
                    {{ t('tasks.selectAll') }}
                </a-checkbox>
                <span class="text-(--m-secondary) text-(length:--m-font-sm)" aria-live="polite">{{
                    t('tasks.selected', { selected: selected.length, total: items.length })
                }}</span>
                <div v-if="selected.length" class="tasks-batch-actions flex min-w-0 items-center gap-[10px] flex-wrap">
                    <a-button v-if="can('move')" size="small" @click="finishSelected">{{
                        t('tasks.finishMany')
                    }}</a-button>
                    <a-button v-if="can('remove')" size="small" type="primary" danger @click="askRemove(selected)">{{
                        t('tasks.deleteMany')
                    }}</a-button>
                </div>
            </div>
            <ul class="m-0 p-0">
                <li
                    v-for="task in items"
                    :key="task.id"
                    class="flex min-w-0 items-center"
                    :class="{ selected: selected.includes(task.id) }"
                >
                    <a-checkbox
                        v-if="canSelect"
                        :checked="selected.includes(task.id)"
                        :aria-label="t('tasks.select', { title: label(task) })"
                        @update:checked="
                            selected = $event ? [...selected, task.id] : selected.filter((id) => id !== task.id)
                        "
                    />
                    <task-item :task="task" @edit="edit" @remove="askRemove" />
                </li>
            </ul>
        </section>
    </task-workspace>
</template>

<style scoped lang="scss">
.tasks-batch {
    margin-bottom: 10px;
}

.tasks-batch-actions {
    margin-left: auto;
}

.tasks-list li {
    padding: 14px 0;
    gap: 16px;
    border-top: 1px solid var(--m-line);

    &.selected {
        background: var(--m-soft);
    }

    > .ant-checkbox-wrapper {
        flex: none;
        min-height: 0;
        margin: 0;
    }
}

@media (width <= 760px) {
    .tasks-list li,
    .tasks-list .task-item {
        align-items: flex-start;
        gap: 10px;
    }

    .tasks-list li > .ant-checkbox-wrapper {
        margin-top: 4px;
    }

    .tasks-list .task-item {
        flex-direction: column;
    }

    .tasks-batch-actions {
        margin-left: 0;
    }
}
</style>
