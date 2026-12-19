<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n, useLocalizedTitle } from '@prism/ui';
import { exampleApi, type Example } from './api';
import { gallery } from './gallery';
import ExampleScenario from './example-scenario.vue';

const props = defineProps<{ id: keyof typeof gallery; title: string }>();
const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const pageRef = ref<HTMLElement>();
const scenarios = computed(() => gallery[props.id]);
const api = computed<Example>(() => exampleApi[props.id]);
const SECTIONS = [
    { id: 'props', type: 'type' },
    { id: 'events', type: 'payload' },
    { id: 'slots', type: 'scope' },
    { id: 'methods', type: 'signature' },
    { id: 'types', type: 'type' },
] as const;
const sections = computed(() => SECTIONS.map((section) => ({ ...section, rows: api.value[section.id] })));
function jumpToSection(id: string) {
    const target = pageRef.value?.querySelector<HTMLElement>(`#${id}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
}
</script>

<template>
    <article v-if="api && scenarios" ref="pageRef" class="example-page">
        <section class="m-card example-card">
            <header class="example-header">
                <h1>{{ title }}</h1>
                <code>{{ api.component }}</code>
            </header>
            <p>{{ getLocalizedTitle(api.usage) }}</p>
            <nav :aria-label="t('examples.demo')">
                <strong>{{ t('examples.count', { count: scenarios.length }) }}</strong>
                <button
                    v-for="scenario in scenarios"
                    :key="scenario.file"
                    type="button"
                    @click="jumpToSection(scenario.file)"
                >
                    {{ getLocalizedTitle(scenario) }}
                </button>
                <button type="button" @click="jumpToSection('api')">API</button>
            </nav>
            <details>
                <summary>{{ t('examples.usage') }}</summary>
                <p>{{ t('examples.setup', { packageName: '@prism/ui' }) }}</p>
            </details>
        </section>
        <example-scenario
            v-for="(scenario, index) in scenarios"
            :key="scenario.file"
            :scenario="scenario"
            :index="index"
        />
        <section id="api" class="m-card example-card" tabindex="-1">
            <h2 class="m-title">API</h2>
            <template v-for="section in sections" :key="section.id">
                <section v-if="section.rows" class="api-section">
                    <h3>{{ t(`examples.${section.id}`) }}</h3>
                    <div
                        v-if="section.rows.length"
                        class="api-table"
                        tabindex="0"
                        role="region"
                        :aria-label="t(`examples.${section.id}`)"
                    >
                        <table>
                            <thead>
                                <tr>
                                    <th scope="col">{{ t('examples.name') }}</th>
                                    <th scope="col">{{ t(`examples.${section.type}`) }}</th>
                                    <th v-if="section.id === 'props'" scope="col">{{ t('examples.fallback') }}</th>
                                    <th scope="col">{{ t('examples.description') }}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="row in section.rows" :key="row.name">
                                    <th scope="row">
                                        <code>{{ row.name }}</code>
                                    </th>
                                    <td>
                                        <code>{{ row.type }}</code>
                                    </td>
                                    <td v-if="section.id === 'props'">
                                        <template v-if="typeof row.fallback === 'object'">{{
                                            getLocalizedTitle(row.fallback)
                                        }}</template>
                                        <code v-else>{{ row.fallback ?? '—' }}</code>
                                    </td>
                                    <td>{{ getLocalizedTitle(row) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p v-else>{{ t(section.id === 'slots' ? 'examples.noSlots' : 'examples.noEvents') }}</p>
                </section>
            </template>
        </section>
    </article>
</template>

<style scoped lang="scss">
.example-page,
.example-card,
.api-section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--m-gap);
}

.example-card,
.api-section {
    gap: 12px;
}

.example-header,
nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
}

.example-header code {
    color: var(--m-primary);
    background: var(--m-soft);
    padding: 2px 8px;
    border-radius: var(--m-radius-sm);
}

h1,
h3,
p {
    margin: 0;
}

h1 {
    font-size: var(--m-font-heading);
}

h3 {
    font-size: var(--m-font-lg);
}

p {
    color: var(--m-secondary);
}

nav {
    gap: 8px;
}

nav button,
summary {
    color: var(--m-primary);
    cursor: pointer;
}

nav button {
    min-height: var(--m-control-sm);
    padding: 4px 10px;
    border-radius: var(--m-radius-md);
    background: var(--m-soft);
    border: 1px solid transparent;

    &:hover {
        border-color: var(--m-primary);
    }
}

#api {
    scroll-margin-block-start: 5em;
}

.api-table {
    overflow: auto;
    border: 1px solid var(--m-line);
    border-radius: var(--m-radius-md);
    font-size: var(--m-font-sm);

    &:focus-visible {
        outline: 2px solid var(--m-primary);
        outline-offset: 2px;
    }
}

.api-section + .api-section {
    margin-top: 8px;
}

table {
    width: 100%;
    min-width: 42em;
    border-collapse: collapse;
    text-align: start;
}

th,
td {
    padding: 10px 12px;
    text-align: start;
    vertical-align: top;
}

th {
    font-weight: var(--m-weight-semibold);
    white-space: nowrap;
}

thead {
    color: var(--m-secondary);
    background: var(--m-bg);
}

tbody {
    tr {
        border-top: 1px solid var(--m-line);
    }

    th {
        color: var(--m-primary);
    }

    td {
        color: var(--m-secondary);

        &:last-child {
            width: 40%;
            color: var(--m-text);
        }
    }
}

@media (width <= 600px) {
    th,
    td {
        padding: 10px;
    }
}
</style>
