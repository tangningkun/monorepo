<script setup lang="ts">
import { computed, onUnmounted, shallowRef } from 'vue';
import { usePermission } from '@prism/auth';
import { useMicro } from '@prism/micro';
import { dueStatus } from '@prism/mock';
import { useTaskSession } from '@prism/mock/task-session';
import { SysUiModuleIcon, SysUiIcon, SysUiUserAvatar, useI18n, useLocalizedTitle } from '@prism/ui';
import MetricCards from '@/components/dashboard/metric-cards.vue';
import TaskSummary from '@/components/dashboard/task-summary.vue';
import TrafficTrend from '@/components/dashboard/traffic-trend.vue';

const { host, basePath } = useMicro();
const { snapshot, hasPermission } = usePermission();
const displayName = computed(() => snapshot.value?.user.displayName.trim());
const onlineModules = shallowRef(host?.modules ?? []);
const unsubscribeModules = host?.onModulesChange?.((modules) => {
    onlineModules.value = modules;
});
onUnmounted(() => unsubscribeModules?.());
const { t, locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const { today, tasks } = useTaskSession();
const taskModule = computed(() => onlineModules.value.find((item) => item.name === 'prism-tasks'));
const dueToday = computed(() => tasks.value.filter((task) => dueStatus(task, today.value) === 'today').length);
const overdue = computed(() => tasks.value.filter((task) => dueStatus(task, today.value) === 'overdue').length);
const formattedToday = computed(() =>
    new Date(`${today.value}T00:00:00`).toLocaleDateString(locale.value, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
    }),
);
</script>

<template>
    <div class="dashboard">
        <section class="welcome">
            <sys-ui-user-avatar />
            <div>
                <h1>{{ displayName ? t('home.greeting', { name: displayName }) : t('home.hello') }}</h1>
                <p>{{ t(host ? 'home.welcome' : 'home.standalone') }}</p>
            </div>
            <router-link
                v-if="hasPermission('prism-workbench:schedule')"
                class="day-summary"
                :to="{ name: 'schedule' }"
            >
                <span><sys-ui-icon name="calendar" size="sm" />{{ formattedToday }}</span>
                <span
                    >{{ t('schedule.today') }} <strong>{{ dueToday }}</strong></span
                >
                <span :class="{ overdue }"
                    >{{ t('schedule.overdue') }} <strong>{{ overdue }}</strong></span
                >
                <sys-ui-icon name="right" size="sm" />
            </router-link>
        </section>
        <MetricCards />
        <div class="dashboard-panels">
            <TrafficTrend />
            <TaskSummary :task-module="taskModule?.name" />
        </div>
        <section v-if="host" class="m-card quick-access">
            <h2 class="m-title">{{ t('home.quick') }}</h2>
            <div class="module-grid">
                <article v-for="item in onlineModules" :key="item.name">
                    <div class="module-symbol"><sys-ui-module-icon :icon="item.icon" /></div>
                    <div>
                        <strong v-if="item.basePath === basePath">{{
                            t('home.current', { name: getLocalizedTitle(item) })
                        }}</strong>
                        <button v-else type="button" @click="host.openModule(item.name)">
                            {{ getLocalizedTitle(item) }} <sys-ui-icon name="right" size="xs" />
                        </button>
                        <p>{{ locale === 'en' && item.descriptionEn ? item.descriptionEn : item.description }}</p>
                    </div>
                    <a
                        v-if="item.entry"
                        :href="item.entry"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="m-icon-button"
                        :aria-label="t('home.openApp', { name: getLocalizedTitle(item) })"
                        :title="t('home.open')"
                        ><sys-ui-icon name="external" size="sm"
                    /></a>
                </article>
            </div>
        </section>
    </div>
</template>
