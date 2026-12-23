<script setup lang="ts">
import { computed, onDeactivated } from 'vue';
import AAlert from 'ant-design-vue/es/alert';
import AProgress from 'ant-design-vue/es/progress';
import AButton from 'ant-design-vue/es/button';
import { usePermission } from '@prism/auth';
import { useMicro } from '@prism/micro';
import { byUrgency } from '@prism/domain';
import { useTaskSession } from '@prism/domain/vue';
import { PrismIcon, useI18n } from '@prism/ui';
import AgendaItem from '@/components/agenda-item.vue';

const props = defineProps<{ taskModule?: string }>();
const { t } = useI18n();
const { host } = useMicro();
const { hasPermission } = usePermission();
const canViewSchedule = computed(() => hasPermission('prism-workbench:schedule'));
const { tasks, today, completed, failure, retryLoad, clearSaveFailure } = useTaskSession();
onDeactivated(clearSaveFailure);
const sorted = computed(() => [...tasks.value].sort(byUrgency(today.value)));
</script>

<template>
    <a-alert v-if="failure === 'load'" type="error" show-icon :message="t('schedule.loadFailed')">
        <template #action>
            <a-button size="small" @click="retryLoad">{{ t('schedule.retry') }}</a-button>
        </template>
    </a-alert>
    <section v-else class="m-card task-summary">
        <header class="m-panel-heading">
            <h2 class="m-title">{{ t('home.tasks') }}</h2>
            <span>{{ t('home.done', { done: completed, total: tasks.length }) }}</span>
        </header>
        <a-alert v-if="failure === 'save'" type="error" show-icon :message="t('schedule.saveFailed')" />
        <a-progress
            :percent="(completed / (tasks.length || 1)) * 100"
            :show-info="false"
            :stroke-width="10"
            stroke-color="var(--m-primary)"
            role="progressbar"
            :aria-valuenow="completed"
            :aria-valuemax="tasks.length || 1"
            :aria-label="t('home.progress')"
        />
        <div class="summary-list max-h-[240px] overflow-auto">
            <agenda-item v-for="task in sorted" :key="task.id" :task="task" />
            <p v-if="!tasks.length">{{ t('home.empty') }}</p>
        </div>
        <footer v-if="canViewSchedule || (host && props.taskModule)" class="m-panel-heading">
            <router-link v-if="canViewSchedule" :to="{ name: 'schedule' }">{{ t('schedule.jump') }}</router-link>
            <a-button v-if="host && props.taskModule" type="text" @click="host.openModule(props.taskModule)">
                {{ t('schedule.manage') }}<prism-icon name="right" size="xs" />
            </a-button>
        </footer>
    </section>
</template>

<style scoped lang="scss">
.task-summary header span {
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}

.task-summary .ant-progress {
    display: block;
    width: 100%;
    margin: 19px 0 10px;
    line-height: 1;
}

footer {
    margin-top: 12px;
    font-size: var(--m-font-sm);
}

footer .ant-btn:not(:disabled) {
    height: auto;
    padding: 0;
    border: 0;
    font: inherit;
    background: transparent;
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--m-primary);
}
</style>
