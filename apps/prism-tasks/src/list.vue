<script setup lang="ts">
import { computed, ref } from 'vue';
import { SysUiButton, SysUiCheckbox, useI18n, useLocalizedTitle } from '@prism/ui';
import TaskWorkspace from './components/task-workspace.vue';
import TaskItem from './components/task-item.vue';
import { visibleSelection } from './model';
import { useTaskCommands } from './task-commands';

const { t } = useI18n();
const label = useLocalizedTitle();
const selected = ref<number[]>([]);
const { can, move } = useTaskCommands(() => {
    selected.value = [];
});
const canSelect = computed(() => can('move') || can('remove'));
function finishSelected() {
    if (move(selected.value, 'done')) {
        selected.value = [];
    }
}
</script>

<template>
    <task-workspace v-slot="{ items, edit, askRemove }" @results="selected = visibleSelection($event, selected)">
        <section class="m-card tasks-list">
            <div v-if="canSelect" class="tasks-batch">
                <sys-ui-checkbox
                    :model-value="selected.length === items.length"
                    :indeterminate="selected.length > 0 && selected.length < items.length"
                    @update:model-value="selected = $event ? items.map((item) => item.id) : []"
                >
                    {{ t('tasks.selectAll') }}
                </sys-ui-checkbox>
                <span aria-live="polite">{{
                    t('tasks.selected', { selected: selected.length, total: items.length })
                }}</span>
                <div v-if="selected.length" class="tasks-batch-actions">
                    <sys-ui-button v-if="can('move')" size="sm" @click="finishSelected">{{
                        t('tasks.finishMany')
                    }}</sys-ui-button>
                    <sys-ui-button v-if="can('remove')" size="sm" variant="danger" @click="askRemove(selected)">{{
                        t('tasks.deleteMany')
                    }}</sys-ui-button>
                </div>
            </div>
            <ul>
                <li v-for="task in items" :key="task.id" :class="{ selected: selected.includes(task.id) }">
                    <input
                        v-if="canSelect"
                        v-model="selected"
                        type="checkbox"
                        :value="task.id"
                        :aria-label="t('tasks.select', { title: label(task) })"
                    />
                    <task-item :task="task" @edit="edit" @remove="askRemove" />
                </li>
            </ul>
        </section>
    </task-workspace>
</template>
