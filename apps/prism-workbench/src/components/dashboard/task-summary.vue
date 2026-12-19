<script setup lang="ts">
import { computed } from 'vue';
import { usePermission } from '@prism/auth';
import { useMicro } from '@prism/micro';
import { byUrgency } from '@prism/mock';
import { useTaskSession } from '@prism/mock/task-session';
import { SysUiIcon, useI18n } from '@prism/ui';
import AgendaItem from './agenda-item.vue';

const props = defineProps<{ taskModule?: string }>();
const { t } = useI18n();
const { host } = useMicro();
const { hasPermission } = usePermission();
const canViewSchedule = computed(() => hasPermission('prism-workbench:schedule'));
const { tasks, today, completed } = useTaskSession();
const sorted = computed(() => [...tasks.value].sort(byUrgency(today.value)));
</script>

<template>
    <section class="m-card task-summary">
        <header class="m-panel-heading">
            <h2 class="m-title">{{ t('home.tasks') }}</h2>
            <span>{{ t('home.done', { done: completed, total: tasks.length }) }}</span>
        </header>
        <progress :max="tasks.length || 1" :value="completed" :aria-label="t('home.progress')"></progress>
        <div class="summary-list">
            <agenda-item v-for="task in sorted" :key="task.id" :task="task" />
            <p v-if="!tasks.length">{{ t('home.empty') }}</p>
        </div>
        <footer v-if="canViewSchedule || (host && props.taskModule)" class="m-panel-heading">
            <router-link v-if="canViewSchedule" :to="{ name: 'schedule' }">{{ t('schedule.jump') }}</router-link>
            <button v-if="host && props.taskModule" type="button" @click="host.openModule(props.taskModule)">
                {{ t('schedule.manage') }}<sys-ui-icon name="right" size="xs" />
            </button>
        </footer>
    </section>
</template>

<style scoped lang="scss">
.task-summary header span {
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}

.task-summary progress {
    display: block;
    width: 100%;
    margin: 19px 0 10px;
    height: 10px;
}

.summary-list {
    max-height: 240px;
    overflow: auto;
}

footer {
    margin-top: 12px;
    font-size: var(--m-font-sm);
}

footer button {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--m-primary);
}
</style>
