<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Collapse as ACollapse, CollapsePanel as ACollapsePanel } from 'ant-design-vue';
import { useI18n, useLocalizedTitle } from '@prism/ui';
import { exampleApi, type Example } from '@/examples/api';
import { gallery } from '@/examples/gallery';
import ExampleScenario from '@/examples/example-scenario.vue';
import { useOutline } from './use-outline';

const props = defineProps<{ id: keyof typeof gallery; title: string; preview?: string; standaloneUrl?: string }>();
const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const contentRef = ref<HTMLElement>();
const { current, jumpToSection } = useOutline(contentRef);
const scenarios = computed(() => gallery[props.id]);
const previewIndex = computed(() => scenarios.value.findIndex(({ file }) => file === props.preview));
const outline = computed(() => [
    ...scenarios.value.map((scenario) => ({ id: scenario.file, label: getLocalizedTitle(scenario) })),
    { id: 'api', label: 'API' },
]);
const api = computed<Example>(() => exampleApi[props.id]);
const SECTIONS = [
    { id: 'props', type: 'type' },
    { id: 'events', type: 'payload' },
    { id: 'slots', type: 'scope' },
    { id: 'methods', type: 'signature' },
    { id: 'types', type: 'type' },
] as const;
const sections = computed(() => SECTIONS.map((section) => ({ ...section, rows: api.value[section.id] })));
</script>

<template>
    <article v-if="preview" class="example-content">
        <header class="m-panel-heading">
            <h1>{{ title }}</h1>
            <router-link :to="{ name: id }">{{ t('examples.back') }}</router-link>
        </header>
        <example-scenario
            v-if="previewIndex >= 0"
            :key="preview"
            :scenario="scenarios[previewIndex]"
            :index="previewIndex"
        />
        <p v-else role="alert">{{ t('examples.notFound') }}</p>
    </article>
    <article v-else class="example-page">
        <section class="m-card example-card">
            <header class="example-header">
                <h1>{{ title }}</h1>
                <code>{{ api.component }}</code>
            </header>
            <p>{{ getLocalizedTitle(api.usage) }}</p>
            <a-collapse ghost>
                <a-collapse-panel key="usage" :header="t('examples.usage')">
                    <p>{{ t('examples.setup', { packageName: '@prism/ui' }) }}</p>
                </a-collapse-panel>
            </a-collapse>
        </section>
        <nav class="m-card example-outline" :aria-label="t('examples.demo')">
            <strong>{{ t('examples.count', { count: scenarios.length }) }}</strong>
            <a-button
                v-for="item in outline"
                :key="item.id"
                type="text"
                :aria-current="current === item.id ? 'location' : undefined"
                :aria-controls="item.id"
                @click="jumpToSection(item.id)"
                >{{ item.label }}</a-button
            >
        </nav>
        <div ref="contentRef" class="example-content">
            <example-scenario
                v-for="(scenario, index) in scenarios"
                :key="scenario.file"
                :scenario="scenario"
                :index="index"
                :standalone-url="standaloneUrl"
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
        </div>
    </article>
</template>

<style scoped lang="scss">
.example-page,
.example-content,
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

.example-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
}

.example-page {
    --example-offset: calc(var(--m-sticky-offset, 0px) + var(--m-gap));
}

.example-outline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    padding: 12px;

    strong {
        padding: 4px 10px;
        color: var(--m-secondary);
        font-size: var(--m-font-sm);
    }

    .ant-btn {
        max-width: 100%;
        min-height: var(--m-hit-size);
        height: auto;
        padding: 5px 10px;
        white-space: normal;
        text-align: start;
        overflow-wrap: anywhere;

        &[aria-current] {
            color: var(--m-primary);
            background: var(--m-soft);
            font-weight: var(--m-weight-medium);
        }
    }
}

@media (width >= 1200px) {
    .example-page {
        grid-template-columns: minmax(0, 1fr) clamp(12em, 16vw, 16em);
    }

    .example-outline {
        grid-area: 1 / 2 / 3 / 3;
        align-self: start;
        position: sticky;
        top: var(--example-offset);
        max-height: calc(100dvh - var(--example-offset) - var(--m-gap));
        overflow: auto;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
    }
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

#api {
    scroll-margin-block-start: var(--example-offset);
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
