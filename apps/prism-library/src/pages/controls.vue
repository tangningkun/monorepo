<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, ref } from 'vue';
import { departments, loadCities, members, mockDelay, priorities, regions } from '@prism/mock';
import { pageSections } from '@prism/micro/registration';
import { examples, library } from '../catalog';
import {
    useI18n,
    useLocalizedTitle,
    SysUiButton,
    SysUiCascader,
    SysUiCheckbox,
    SysUiConfirmDialog,
    SysUiDatePicker,
    SysUiDialog,
    SysUiEmpty,
    SysUiIcon,
    SysUiInput,
    SysUiLoading,
    SysUiNumberInput,
    SysUiPagination,
    SysUiSelect,
    SysUiSwitch,
    SysUiTag,
    SysUiTreeSelect,
    type ControlSize,
    type DateValue,
    type LoadChildren,
    type OptionKey,
} from '@prism/ui';

const CONTROL_SIZES = ['sm', 'md', 'lg'] as const;
const TAG_KEYS = ['interaction', 'design', 'accessibility'] as const;
const TASK_TITLE_MAX_LENGTH = 30;
const MOCK_RESULT_COUNT = 86;
const MOCK_RECENT_RESULT_COUNT = 8;
const LOADING_DELAY_MS = 200;
const MOCK_CONFIRM_DELAY_MS = 750;
const MOCK_REFRESH_DELAY_MS = 1_400;

const { t } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const exampleSections = pageSections(examples, library.groups);
const controlSize = ref<ControlSize>('md');
const isDisabled = ref(false);
const isReadonly = ref(false);
const controlProps = computed(() => ({
    size: controlSize.value,
    disabled: isDisabled.value,
    readonly: isReadonly.value,
}));
// 未编辑的样例跟随语言；一旦写入（包括空字符串）即按用户原文显示。
const editedTitle = ref<string>();
const taskTitle = computed({
    get: () => editedTitle.value ?? t('controls.initial'),
    set: (value: string) => {
        editedTitle.value = value;
    },
});
const estimatedHours = ref<number | null>(0);
const selectedPriority = ref<OptionKey | null>(0);
const selectedMemberIds = ref<OptionKey[]>([0]);
const currentYear = new Date().getFullYear();
const deadline = ref<DateValue>(null);
const dateRange = ref<DateValue>(null);
const selectedTeamIds = ref<OptionKey[]>(['web']);
const selectedCityPath = ref<OptionKey[]>([]);
const shouldFailNextLoad = ref(false);
const loadRegionCities: LoadChildren = (node, signal) => {
    const shouldFail = shouldFailNextLoad.value;
    shouldFailNextLoad.value = false;
    return loadCities(node.value, signal, shouldFail);
};

const selectedTags = ref([...TAG_KEYS]);
const areAllTagsSelected = computed(() => selectedTags.value.length === TAG_KEYS.length);
const isNotificationEnabled = ref(true);
function setAllTagsSelected(isSelected: boolean) {
    selectedTags.value = isSelected ? [...TAG_KEYS] : [];
}
function removeTag(tag: (typeof TAG_KEYS)[number]) {
    selectedTags.value = selectedTags.value.filter((selectedTag) => selectedTag !== tag);
}
function addMissingTag() {
    const missingTag = TAG_KEYS.find((tag) => !selectedTags.value.includes(tag));
    if (missingTag) {
        selectedTags.value.push(missingTag);
    }
}

const isEditDialogOpen = ref(false);
const draftTitle = ref('');
const draftPriority = ref<OptionKey | null>(null);
const isUnsavedWarningVisible = ref(false);
const isClearDialogOpen = ref(false);
const shouldFailNextSubmit = ref(false);
const savedTitle = ref<string>();
const feedbackMessage = computed(() =>
    savedTitle.value === undefined
        ? t('controls.hint')
        : savedTitle.value
          ? t('controls.saved', { title: savedTitle.value })
          : t('controls.removed'),
);
function openEditDialog() {
    draftTitle.value = taskTitle.value;
    draftPriority.value = selectedPriority.value;
    isUnsavedWarningVisible.value = false;
    isEditDialogOpen.value = true;
}
function canCloseEditDialog() {
    isUnsavedWarningVisible.value =
        draftTitle.value !== taskTitle.value || draftPriority.value !== selectedPriority.value;
    return !isUnsavedWarningVisible.value;
}
function saveTaskDraft() {
    taskTitle.value = draftTitle.value.trim();
    selectedPriority.value = draftPriority.value;
    isEditDialogOpen.value = false;
    savedTitle.value = taskTitle.value;
}
async function requestTitleClear(signal: AbortSignal) {
    await mockDelay(MOCK_CONFIRM_DELAY_MS, signal);
    if (shouldFailNextSubmit.value) {
        shouldFailNextSubmit.value = false;
        throw new Error(t('controls.retry'));
    }
}
function handleTitleCleared() {
    taskTitle.value = '';
    isEditDialogOpen.value = false;
    savedTitle.value = '';
}

const currentPage = ref(2);
const pageSize = ref(10);
const totalCount = ref(MOCK_RESULT_COUNT);
const isLoading = ref(false);
const isBlocking = ref(true);
let refreshController: AbortController | undefined;
function cancelRefresh() {
    refreshController?.abort();
    refreshController = undefined;
    isLoading.value = false;
}
onDeactivated(cancelRefresh);
onBeforeUnmount(cancelRefresh);
async function refreshResults() {
    cancelRefresh();
    const controller = new AbortController();
    refreshController = controller;
    isLoading.value = true;
    try {
        await mockDelay(MOCK_REFRESH_DELAY_MS, controller.signal);
        totalCount.value = MOCK_RESULT_COUNT;
    } catch (error) {
        if (!controller.signal.aborted) {
            throw error;
        }
    } finally {
        if (refreshController === controller) {
            isLoading.value = false;
            refreshController = undefined;
        }
    }
}
</script>

<template>
    <section class="controls-library">
        <header class="toolbar row">
            <div>
                <h1>
                    {{ t('controls.title') }}
                    <sys-ui-tag tone="primary" size="sm">{{
                        t('controls.count', { count: examples.length })
                    }}</sys-ui-tag>
                </h1>
                <p>{{ t('controls.intro') }}</p>
            </div>
            <div class="row">
                <div class="sizes" role="group" :aria-label="t('controls.size')">
                    <button
                        v-for="key in CONTROL_SIZES"
                        :key="key"
                        type="button"
                        :aria-pressed="controlSize === key"
                        @click="controlSize = key"
                    >
                        {{ t(`controls.${key}`) }}
                    </button>
                </div>
                <sys-ui-switch v-model="isReadonly" size="sm">{{ t('controls.readonly') }}</sys-ui-switch>
                <sys-ui-switch v-model="isDisabled" size="sm">{{ t('controls.disabled') }}</sys-ui-switch>
            </div>
        </header>
        <nav class="m-card example-index" :aria-label="t('library.guide')">
            <h2><sys-ui-icon name="grid" />{{ t('library.guide') }}</h2>
            <div v-for="section in exampleSections" :key="section.group?.id" class="row">
                <strong v-if="section.group">{{ getLocalizedTitle(section.group) }}</strong>
                <router-link v-for="page in section.pages" :key="page.id" :to="{ name: page.id }">{{
                    getLocalizedTitle(page)
                }}</router-link>
            </div>
        </nav>
        <article class="m-card">
            <h2><sys-ui-icon name="tasks" />{{ t('controls.text') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-title">{{ t('controls.task') }}</label>
                    <sys-ui-input
                        id="example-title"
                        v-model="taskTitle"
                        v-bind="controlProps"
                        :placeholder="t('controls.placeholder')"
                        :max-length="TASK_TITLE_MAX_LENGTH"
                        clearable
                    >
                        <template #suffix
                            ><small>{{ taskTitle.length }}/{{ TASK_TITLE_MAX_LENGTH }}</small></template
                        >
                    </sys-ui-input>
                </div>
                <div>
                    <label for="example-hours">{{ t('controls.estimate') }}</label>
                    <sys-ui-number-input
                        id="example-hours"
                        v-model="estimatedHours"
                        v-bind="controlProps"
                        :min="0"
                        :max="120"
                        :precision="2"
                        :step="0.5"
                        clearable
                        aria-describedby="hours-help"
                    >
                        <template #suffix
                            ><small>{{ t('controls.hours') }}</small></template
                        >
                    </sys-ui-number-input>
                </div>
            </div>
            <p id="hours-help">{{ t('controls.hoursHelp') }}</p>
        </article>
        <article class="m-card">
            <h2><sys-ui-icon name="users" />{{ t('controls.choices') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-priority">{{ t('controls.priority') }}</label>
                    <sys-ui-select
                        id="example-priority"
                        v-model="selectedPriority"
                        v-bind="controlProps"
                        :options="priorities"
                        clearable
                    />
                </div>
                <div>
                    <label for="example-owners">{{ t('controls.members') }}</label>
                    <sys-ui-select
                        id="example-owners"
                        v-model="selectedMemberIds"
                        v-bind="controlProps"
                        :options="members"
                        :placeholder="t('controls.search')"
                        multiple
                        searchable
                        clearable
                    />
                </div>
            </div>
            <p class="row">
                <span
                    >{{ t('controls.priorityKey') }}<code>{{ selectedPriority ?? 'null' }}</code></span
                >
                <span
                    >{{ t('controls.membersKey') }}<code>{{ JSON.stringify(selectedMemberIds) }}</code></span
                >
            </p>
        </article>
        <article class="m-card">
            <h2><sys-ui-icon name="calendar" />{{ t('controls.dates') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-date">{{ t('controls.deadline') }}</label>
                    <sys-ui-date-picker
                        id="example-date"
                        v-model="deadline"
                        v-bind="controlProps"
                        :min="`${currentYear}-01-01`"
                        :max="`${currentYear}-12-31`"
                        clearable
                    />
                </div>
                <div>
                    <label for="example-period">{{ t('controls.period') }}</label>
                    <sys-ui-date-picker id="example-period" v-model="dateRange" v-bind="controlProps" range clearable />
                </div>
            </div>
            <p>{{ t('controls.dateHelp', { year: currentYear }) }}</p>
        </article>
        <article class="m-card">
            <h2><sys-ui-icon name="mdi:layers-triple-outline" />{{ t('controls.hierarchy') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-teams">{{ t('controls.teams') }}</label>
                    <sys-ui-tree-select
                        id="example-teams"
                        v-model="selectedTeamIds"
                        v-bind="controlProps"
                        :options="departments"
                        multiple
                        :check-strictly="false"
                        clearable
                    />
                </div>
                <div>
                    <label for="example-city">{{ t('controls.city') }}</label>
                    <sys-ui-cascader
                        id="example-city"
                        v-model="selectedCityPath"
                        v-bind="controlProps"
                        :options="regions"
                        :load-children="loadRegionCities"
                        clearable
                    />
                </div>
            </div>
            <sys-ui-checkbox v-model="shouldFailNextLoad" size="sm">{{ t('controls.failLoad') }}</sys-ui-checkbox>
        </article>
        <article class="m-card">
            <h2><sys-ui-icon name="icons" />{{ t('controls.tags') }}</h2>
            <div class="row">
                <sys-ui-switch v-model="isNotificationEnabled" v-bind="controlProps">{{
                    t('controls.notify')
                }}</sys-ui-switch>
                <sys-ui-checkbox
                    v-bind="controlProps"
                    :model-value="areAllTagsSelected"
                    :indeterminate="!areAllTagsSelected && !!selectedTags.length"
                    @change="setAllTagsSelected"
                    >{{ t('controls.allTags') }}</sys-ui-checkbox
                >
            </div>
            <div class="row">
                <sys-ui-tag
                    v-for="tag in selectedTags"
                    :key="tag"
                    :size="controlSize"
                    :tone="tag === 'interaction' ? 'primary' : tag === 'design' ? 'warning' : 'success'"
                    :closable="!isReadonly && !isDisabled"
                    @close="removeTag(tag)"
                    >{{ t(`controls.${tag}`) }}</sys-ui-tag
                >
                <sys-ui-button
                    variant="text"
                    :size="controlSize"
                    :disabled="isDisabled || isReadonly || areAllTagsSelected"
                    @click="addMissingTag"
                    ><template #icon><sys-ui-icon name="plus" size="sm" /></template
                    >{{ t('controls.addTag') }}</sys-ui-button
                >
            </div>
        </article>
        <article class="m-card">
            <h2><sys-ui-icon name="message" />{{ t('controls.dialogs') }}</h2>
            <div class="row">
                <sys-ui-button
                    variant="primary"
                    :size="controlSize"
                    :disabled="isDisabled || isReadonly"
                    @click="openEditDialog"
                    >{{ t('controls.edit') }}</sys-ui-button
                >
                <sys-ui-button
                    variant="danger"
                    :size="controlSize"
                    :disabled="isDisabled || isReadonly || !taskTitle"
                    @click="isClearDialogOpen = true"
                    >{{ t('controls.clear') }}</sys-ui-button
                >
                <sys-ui-checkbox v-model="shouldFailNextSubmit" size="sm">{{ t('controls.fail') }}</sys-ui-checkbox>
            </div>
            <p role="status">{{ feedbackMessage }}</p>
        </article>
        <article class="m-card results">
            <div class="row toolbar">
                <h2><sys-ui-icon name="grid" />{{ t('controls.results') }}</h2>
                <div class="row">
                    <sys-ui-switch v-model="isBlocking" size="sm">{{ t('controls.blocking') }}</sys-ui-switch>
                    <sys-ui-button size="sm" :loading="isLoading" @click="refreshResults"
                        ><template #icon><sys-ui-icon name="refresh" size="xs" /></template
                        >{{ t('controls.reload') }}</sys-ui-button
                    >
                </div>
            </div>
            <sys-ui-loading
                :active="isLoading"
                :delay="LOADING_DELAY_MS"
                :blocking="isBlocking"
                :text="t('controls.loading')"
            >
                <div v-if="totalCount" class="row preview toolbar">
                    <span>{{
                        t('controls.range', {
                            from: (currentPage - 1) * pageSize + 1,
                            to: Math.min(currentPage * pageSize, totalCount),
                        })
                    }}</span>
                    <div class="row">
                        <sys-ui-button size="sm" @click="totalCount = MOCK_RECENT_RESULT_COUNT">{{
                            t('controls.recent')
                        }}</sys-ui-button>
                        <sys-ui-button size="sm" @click="totalCount = 0">{{ t('controls.none') }}</sys-ui-button>
                    </div>
                </div>
                <sys-ui-empty v-else compact :description="t('controls.empty')">
                    <template #actions
                        ><sys-ui-button variant="text" size="sm" @click="totalCount = MOCK_RESULT_COUNT">{{
                            t('controls.reset')
                        }}</sys-ui-button></template
                    >
                </sys-ui-empty>
                <sys-ui-pagination
                    v-model:page="currentPage"
                    v-model:page-size="pageSize"
                    :total="totalCount"
                    :size="controlSize"
                    :disabled="isDisabled"
                />
            </sys-ui-loading>
        </article>
        <sys-ui-dialog
            v-model:open="isEditDialogOpen"
            :title="t('controls.editTask')"
            :before-close="canCloseEditDialog"
        >
            <div class="fields">
                <div>
                    <label for="draft-title">{{ t('controls.task') }}</label>
                    <sys-ui-input
                        id="draft-title"
                        v-model="draftTitle"
                        autofocus
                        :max-length="TASK_TITLE_MAX_LENGTH"
                        @input="isUnsavedWarningVisible = false"
                    />
                </div>
                <div>
                    <label for="draft-priority">{{ t('controls.priority') }}</label>
                    <sys-ui-select
                        id="draft-priority"
                        v-model="draftPriority"
                        :options="priorities"
                        @change="isUnsavedWarningVisible = false"
                    />
                </div>
            </div>
            <p v-if="isUnsavedWarningVisible" role="alert">{{ t('controls.unsaved') }}</p>
            <template #footer>
                <sys-ui-button variant="text" @click="isClearDialogOpen = true">{{
                    t('controls.clear')
                }}</sys-ui-button>
                <sys-ui-button @click="isEditDialogOpen = false">{{ t('controls.discard') }}</sys-ui-button>
                <sys-ui-button variant="primary" :disabled="!draftTitle.trim()" @click="saveTaskDraft">{{
                    t('controls.save')
                }}</sys-ui-button>
            </template>
        </sys-ui-dialog>
        <sys-ui-confirm-dialog
            v-model:open="isClearDialogOpen"
            :title="t('controls.confirmTitle')"
            :message="t('controls.confirmMessage')"
            :confirm-text="t('controls.confirm')"
            :confirm-action="requestTitleClear"
            @confirm="handleTitleCleared"
        />
    </section>
</template>

<style scoped lang="scss">
.controls-library {
    display: grid;
    gap: var(--m-gap);
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > header,
    .example-index,
    .results {
        grid-column: 1 / -1;
    }
}

.example-index {
    display: grid;
    gap: 12px;

    strong {
        min-width: 6em;
        color: var(--m-secondary);
        font-size: var(--m-font-sm);
    }

    a {
        padding: 4px 10px;
        border-radius: var(--m-radius-sm);
        background: var(--m-soft);
        transition: var(--m-transition-color);

        &:hover {
            color: white;
            background: var(--m-solid);
        }
    }
}

h1,
h2,
.row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
}

h1,
h2,
p {
    margin: 0;
}

h1 {
    font-size: var(--m-font-heading);
}

h2 {
    font-size: var(--m-font-lg);
    font-weight: var(--m-weight-semibold);
    gap: 9px;

    .m-icon {
        color: var(--m-primary);
    }
}

p,
small {
    font-size: var(--m-font-sm);
    color: var(--m-muted);
}

p[role='alert'] {
    margin-top: 8px;
    color: var(--m-negative);
}

code {
    color: var(--m-primary);
}

.toolbar {
    justify-content: space-between;
}

.sizes {
    display: flex;
    gap: 3px;
    background: var(--m-hover);
    padding: 3px;
    border-radius: var(--m-radius-md);

    button {
        min-width: 38px;
        padding: 4px 10px;
        font-size: var(--m-font-sm);
        border-radius: var(--m-radius-sm);
        color: var(--m-secondary);
    }

    [aria-pressed='true'] {
        color: var(--m-primary);
        background: var(--m-surface);
        box-shadow: var(--m-shadow);
        font-weight: var(--m-weight-semibold);
    }
}

article {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 16px;
}

.fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(170px, 100%), 1fr));
    gap: 14px;
}

label {
    display: block;
    font-size: var(--m-font-sm);
    margin-bottom: 6px;
    color: var(--m-secondary);
}

.preview {
    padding: 12px 16px;
    margin-bottom: 16px;
    background: var(--m-bg);
    border-radius: var(--m-radius-md);
    color: var(--m-secondary);
}

@media (width <= 1050px) {
    .controls-library {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
