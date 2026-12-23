<script setup lang="ts">
import { computed, onUnmounted, shallowRef } from 'vue';
import AButton from 'ant-design-vue/es/button';
import { usePermission } from '@prism/auth';
import { useMicro } from '@prism/micro';
import { dueStatus } from '@prism/domain';
import { useTaskSession } from '@prism/domain/vue';
import { PrismModuleIcon, PrismIcon, PrismUserAvatar, useI18n, useLocalizedTitle } from '@prism/ui';
import MetricCards from './metric-cards.vue';
import TaskSummary from './task-summary.vue';
import TrafficTrend from './traffic-trend.vue';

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
const { today, tasks, failure } = useTaskSession();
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
    <div class="dashboard grid grid-cols-1 gap-(--m-gap)">
        <section class="welcome">
            <prism-user-avatar />
            <div>
                <h1>{{ displayName ? t('home.greeting', { name: displayName }) : t('home.hello') }}</h1>
                <p>{{ t(host ? 'home.welcome' : 'home.standalone') }}</p>
            </div>
            <router-link
                v-if="hasPermission('prism-workbench:schedule')"
                class="day-summary ml-auto flex flex-wrap items-center"
                :to="{ name: 'schedule' }"
            >
                <span><prism-icon name="calendar" size="sm" />{{ formattedToday }}</span>
                <template v-if="failure !== 'load'">
                    <span
                        >{{ t('schedule.today') }} <strong>{{ dueToday }}</strong></span
                    >
                    <span :class="{ overdue }"
                        >{{ t('schedule.overdue') }} <strong>{{ overdue }}</strong></span
                    >
                </template>
                <prism-icon name="right" size="sm" />
            </router-link>
        </section>
        <MetricCards />
        <div class="dashboard-panels grid gap-(--m-gap)">
            <TrafficTrend />
            <TaskSummary :task-module="taskModule?.name" />
        </div>
        <section v-if="host" class="m-card quick-access">
            <h2 class="m-title">{{ t('home.quick') }}</h2>
            <div class="module-grid grid gap-[12px]">
                <article v-for="item in onlineModules" :key="item.name">
                    <div class="module-symbol"><prism-module-icon :icon="item.icon" /></div>
                    <div>
                        <strong v-if="item.basePath === basePath">{{
                            t('home.current', { name: getLocalizedTitle(item) })
                        }}</strong>
                        <a-button v-else type="text" @click="host.openModule(item.name)">
                            {{ getLocalizedTitle(item) }} <prism-icon name="right" size="xs" />
                        </a-button>
                        <p>{{ locale === 'en' && item.descriptionEn ? item.descriptionEn : item.description }}</p>
                    </div>
                    <a-button
                        v-if="item.entry"
                        type="text"
                        :href="item.entry"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="m-icon-button"
                        :aria-label="t('home.openApp', { name: getLocalizedTitle(item) })"
                        :title="t('home.open')"
                        ><prism-icon name="external" size="sm"
                    /></a-button>
                </article>
            </div>
        </section>
    </div>
</template>

<style scoped lang="scss">
.welcome,
.welcome span,
.module-grid article,
.module-grid button {
    display: flex;
    align-items: center;
}

.dashboard-panels {
    grid-template-columns: minmax(0, 1.85fr) minmax(292px, 1fr);
}

.welcome {
    gap: 16px;
    padding: 5px 0;
}

.welcome .m-avatar {
    width: 58px;
}

.welcome h1 {
    margin: 0 0 3px;
    font-size: clamp(20px, 1.8vw, 26px);
    line-height: 1.4;
}

.welcome p,
.module-grid p {
    margin: 0;
    color: var(--m-muted);
    font-size: var(--m-font-sm);
}

.day-summary {
    gap: 6px 16px;
    font-size: var(--m-font-sm);
    color: var(--m-secondary);
}

.day-summary span {
    gap: 6px;
}

.day-summary:hover,
.day-summary strong {
    color: var(--m-primary);
}

.day-summary .overdue strong {
    color: var(--m-negative);
}

.module-grid {
    margin-top: 16px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 265px), 1fr));
}

.module-grid article {
    position: relative;
    gap: 12px;
    padding: 14px;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-lg);
}

.module-symbol {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    flex: none;
    color: var(--m-primary);
    background: var(--m-soft);
    border-radius: var(--m-radius-lg);
}

.module-grid button.ant-btn {
    position: static;
    height: auto;
    padding: 0;
    border: 0;
    font: inherit;
    color: inherit;
    text-align: left;
    white-space: normal;
    background: transparent;
    gap: 4px;
    font-weight: var(--m-weight-semibold);
}

.module-grid button::after {
    content: '';
    position: absolute;
    inset: 0;
}

.module-grid button.ant-btn:hover {
    color: var(--m-primary);
}

.module-grid a {
    position: relative;
    margin-left: auto;
}

.module-grid p {
    margin-top: 4px;
    font-size: var(--m-font-xs);
}

@media (width <= 980px) {
    .dashboard-panels {
        grid-template-columns: minmax(0, 1fr);
    }

    .welcome {
        flex-wrap: wrap;
    }

    .day-summary {
        width: 100%;
    }
}

@media (width <= 620px) {
    .welcome {
        gap: 10px;
    }

    .welcome > div {
        flex: 1;
    }

    .day-summary span:first-child {
        width: 100%;
    }

    .welcome .m-avatar {
        width: 46px;
    }
}
</style>
