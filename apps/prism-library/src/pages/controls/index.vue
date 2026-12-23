<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, ref, watch } from 'vue';
import {
    Button as AButton,
    Cascader as ACascader,
    Checkbox as ACheckbox,
    DatePicker as ADatePicker,
    Empty as AEmpty,
    Input as AInput,
    InputNumber as AInputNumber,
    Modal as AModal,
    Pagination as APagination,
    RangePicker as ARangePicker,
    Select as ASelect,
    Spin as ASpin,
    Switch as ASwitch,
    Tag as ATag,
    TreeSelect as ATreeSelect,
    type CascaderProps,
} from 'ant-design-vue';
import { departments, loadCities, members, mockDelay, priorities, regions } from '@prism/mock';
import { pageSections } from '@prism/micro/registration';
import { examples, library } from '../../catalog';
import { PrismIcon, useI18n, useLocalizedTitle } from '@prism/ui';

const CONTROL_SIZES = { small: 'sm', middle: 'md', large: 'lg' } as const;
const TAG_KEYS = ['interaction', 'design', 'accessibility'] as const;
const TASK_TITLE_MAX_LENGTH = 30;
const MOCK_RESULT_COUNT = 86;
const MOCK_RECENT_RESULT_COUNT = 8;
const LOADING_DELAY_MS = 200;
const MOCK_CONFIRM_DELAY_MS = 750;
const MOCK_REFRESH_DELAY_MS = 1_400;

const { t, locale } = useI18n();
const getLocalizedTitle = useLocalizedTitle();
const exampleSections = pageSections(examples, library.groups);
const controlSize = ref<keyof typeof CONTROL_SIZES>('middle');
const compactSize = computed(() => (controlSize.value === 'small' ? 'small' : 'default'));
const isDisabled = ref(false);
const isReadonly = ref(false);
const locked = computed(() => isDisabled.value || isReadonly.value);
const controlProps = computed(() => ({ size: controlSize.value, disabled: locked.value }));
// 未编辑的样例跟随语言；一旦写入（包括空字符串）即按用户原文显示。
const editedTitle = ref<string>();
const taskTitle = computed({
    get: () => editedTitle.value ?? t('controls.initial'),
    set: (value: string) => {
        editedTitle.value = value;
    },
});
const estimatedHours = ref<number | undefined>(0);
const selectedPriority = ref<number | undefined>(0);
const selectedMemberIds = ref<(string | number)[]>([0]);
const currentYear = new Date().getFullYear();
const deadline = ref<string>();
const dateRange = ref<[string, string]>();
const selectedTeamIds = ref(['web']);
const selectedCityPath = ref<CascaderProps['value']>([]);
const shouldFailNextLoad = ref(false);
/** 按当前语言转换选项展示名，保留选项的原始业务键。 */
const localizedLabel = (option: { label: string; labelEn: string }) =>
    locale.value === 'en' ? option.labelEn : option.label;
const priorityOptions = computed(() => priorities.map((option) => ({ ...option, label: localizedLabel(option) })));
const departmentOptions = computed(() =>
    departments.map((group) => ({
        value: group.value,
        title: localizedLabel(group),
        children: group.children.map((team) => ({ ...team, title: localizedLabel(team) })),
    })),
);
const cities = ref<Record<string, Awaited<ReturnType<typeof loadCities>>>>({});
const cityRequests = new Map<string, AbortController>();
const regionOptions = computed(() =>
    regions.map((region) => ({
        value: region.value,
        label: localizedLabel(region),
        isLeaf: false,
        children: cities.value[region.value]?.map((city) => ({
            value: city.value,
            label: localizedLabel(city),
            isLeaf: true,
        })),
    })),
);
/** 按地区复用在途请求与已加载城市；失败允许展开重试，取消后不再回填。 */
const loadRegionCities: CascaderProps['loadData'] = async ([region]) => {
    const key = region.value;
    if (typeof key !== 'string' || cities.value[key]?.length || cityRequests.has(key)) {
        return;
    }
    const controller = new AbortController();
    cityRequests.set(key, controller);
    const shouldFail = shouldFailNextLoad.value;
    shouldFailNextLoad.value = false;
    try {
        const result = await loadCities(key, controller.signal, shouldFail);
        if (!controller.signal.aborted) {
            cities.value[key] = result;
        }
    } catch {
        // Empty children end the Cascader spinner while keeping the branch expandable for retry.
        if (!controller.signal.aborted) {
            cities.value[key] = [];
        }
    } finally {
        if (cityRequests.get(key) === controller) {
            cityRequests.delete(key);
        }
    }
};

const selectedTags = ref([...TAG_KEYS]);
const areAllTagsSelected = computed(() => selectedTags.value.length === TAG_KEYS.length);
const isNotificationEnabled = ref(true);
/** 用标签全集或空数组替换选择，不修改展示用的候选项。 */
function setAllTagsSelected(isSelected: boolean) {
    selectedTags.value = isSelected ? [...TAG_KEYS] : [];
}
/** 关闭标签时只从当前选择移除该键。 */
function removeTag(tag: (typeof TAG_KEYS)[number]) {
    selectedTags.value = selectedTags.value.filter((selectedTag) => selectedTag !== tag);
}
/** 按候选顺序补回首个缺失标签；已全选时保持不变。 */
function addMissingTag() {
    const missingTag = TAG_KEYS.find((tag) => !selectedTags.value.includes(tag));
    if (missingTag) {
        selectedTags.value.push(missingTag);
    }
}

const isEditDialogOpen = ref(false);
const draftTitle = ref('');
const draftPriority = ref<number>();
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
/** 从已保存值复制新的对话框草稿，清除上次关闭警告。 */
function openEditDialog() {
    draftTitle.value = taskTitle.value;
    draftPriority.value = selectedPriority.value;
    isUnsavedWarningVisible.value = false;
    isEditDialogOpen.value = true;
}
/** 标题或优先级有草稿时阻止直接关闭，等待用户决定。 */
function closeEditDialog() {
    isUnsavedWarningVisible.value =
        draftTitle.value !== taskTitle.value || draftPriority.value !== selectedPriority.value;
    if (!isUnsavedWarningVisible.value) {
        isEditDialogOpen.value = false;
    }
}
/** 将草稿提交到当前示例并更新提示，不写入业务任务。 */
function saveTaskDraft() {
    taskTitle.value = draftTitle.value.trim();
    selectedPriority.value = draftPriority.value;
    isEditDialogOpen.value = false;
    savedTitle.value = taskTitle.value;
}
const isSubmitting = ref(false);
const submitFailed = ref(false);
let clearController: AbortController | undefined;
/** 中止清空操作并重置确认对话框，保留原始任务标题。 */
function cancelClear() {
    clearController?.abort();
    clearController = undefined;
    isSubmitting.value = false;
    submitFailed.value = false;
    isClearDialogOpen.value = false;
}
/** 仅当前请求成功才清空标题；防止重复提交，模拟失败后允许用户重试。 */
async function requestTitleClear() {
    if (isSubmitting.value) {
        return;
    }
    const controller = new AbortController();
    clearController = controller;
    isSubmitting.value = true;
    submitFailed.value = false;
    try {
        await mockDelay(MOCK_CONFIRM_DELAY_MS, controller.signal);
        if (controller.signal.aborted) {
            return;
        }
        if (shouldFailNextSubmit.value) {
            shouldFailNextSubmit.value = false;
            submitFailed.value = true;
            return;
        }
        taskTitle.value = '';
        isEditDialogOpen.value = false;
        isClearDialogOpen.value = false;
        savedTitle.value = '';
    } catch (error) {
        if (!controller.signal.aborted) {
            throw error;
        }
    } finally {
        if (clearController === controller) {
            clearController = undefined;
            isSubmitting.value = false;
        }
    }
}

const currentPage = ref(2);
const pageSize = ref(10);
const totalCount = ref(MOCK_RESULT_COUNT);
const isLoading = ref(false);
const isBlocking = ref(true);
let refreshController: AbortController | undefined;
/** 中止未完成的模拟刷新，释放加载状态及请求引用。 */
function cancelRefresh() {
    refreshController?.abort();
    refreshController = undefined;
    isLoading.value = false;
}
watch([totalCount, pageSize], ([total, size]) => {
    currentPage.value = Math.min(currentPage.value, Math.max(1, Math.ceil(total / size)));
});
/** 缓存页停用或卸载时同时取消刷新、清空和级联查询，释放请求引用。 */
function stopRequests() {
    cancelRefresh();
    cancelClear();
    isEditDialogOpen.value = false;
    for (const controller of cityRequests.values()) {
        controller.abort();
    }
    cityRequests.clear();
}
onDeactivated(stopRequests);
onBeforeUnmount(stopRequests);
/** 启动新刷新前取消旧请求；仅当前请求负责结束加载。 */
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
                    <a-tag color="processing">{{ t('controls.count', { count: examples.length }) }}</a-tag>
                </h1>
                <p>{{ t('controls.intro') }}</p>
            </div>
            <div class="row">
                <div class="flex flex-wrap gap-1" role="group" :aria-label="t('controls.size')">
                    <a-button
                        v-for="(label, key) in CONTROL_SIZES"
                        :key="key"
                        size="small"
                        :type="controlSize === key ? 'primary' : 'text'"
                        :aria-pressed="controlSize === key"
                        @click="controlSize = key"
                    >
                        {{ t(`controls.${label}`) }}
                    </a-button>
                </div>
                <label class="flex items-center gap-2"
                    ><a-switch v-model:checked="isReadonly" size="small" :aria-label="t('controls.readonly')" />{{
                        t('controls.readonly')
                    }}</label
                >
                <label class="flex items-center gap-2"
                    ><a-switch v-model:checked="isDisabled" size="small" :aria-label="t('controls.disabled')" />{{
                        t('controls.disabled')
                    }}</label
                >
            </div>
        </header>
        <nav class="m-card example-index" :aria-label="t('library.guide')">
            <h2><prism-icon name="grid" />{{ t('library.guide') }}</h2>
            <div v-for="section in exampleSections" :key="section.group?.id" class="row">
                <strong v-if="section.group">{{ getLocalizedTitle(section.group) }}</strong>
                <router-link v-for="page in section.pages" :key="page.id" :to="{ name: page.id }">{{
                    getLocalizedTitle(page)
                }}</router-link>
            </div>
        </nav>
        <article class="m-card">
            <h2><prism-icon name="tasks" />{{ t('controls.text') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-title">{{ t('controls.task') }}</label>
                    <a-input
                        id="example-title"
                        v-model:value="taskTitle"
                        :size="controlSize"
                        :disabled="isDisabled"
                        :readonly="isReadonly"
                        :placeholder="t('controls.placeholder')"
                        :max-length="TASK_TITLE_MAX_LENGTH"
                        allow-clear
                    >
                        <template #suffix
                            ><small>{{ taskTitle.length }}/{{ TASK_TITLE_MAX_LENGTH }}</small></template
                        >
                    </a-input>
                </div>
                <div>
                    <label for="example-hours">{{ t('controls.estimate') }}</label>
                    <a-input-number
                        id="example-hours"
                        v-model:value="estimatedHours"
                        :size="controlSize"
                        :disabled="isDisabled"
                        :readonly="isReadonly"
                        :min="0"
                        :max="120"
                        :precision="2"
                        :step="0.5"
                        class="w-full!"
                        aria-describedby="hours-help"
                    >
                        <template #addonAfter>
                            <small>{{ t('controls.hours') }}</small>
                            <a-button
                                v-if="estimatedHours != null && !locked"
                                type="text"
                                size="small"
                                :aria-label="t('ui.clearNumber')"
                                @click="estimatedHours = undefined"
                            >
                                <template #icon><prism-icon name="close" size="xs" /></template>
                            </a-button>
                        </template>
                    </a-input-number>
                </div>
            </div>
            <p id="hours-help">{{ t('controls.hoursHelp') }}</p>
        </article>
        <article class="m-card">
            <h2><prism-icon name="users" />{{ t('controls.choices') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-priority">{{ t('controls.priority') }}</label>
                    <a-select
                        id="example-priority"
                        v-model:value="selectedPriority"
                        class="w-full"
                        v-bind="controlProps"
                        :options="priorityOptions"
                        allow-clear
                    />
                </div>
                <div>
                    <label for="example-owners">{{ t('controls.members') }}</label>
                    <a-select
                        id="example-owners"
                        v-model:value="selectedMemberIds"
                        class="w-full"
                        v-bind="controlProps"
                        :options="members"
                        :placeholder="t('controls.search')"
                        mode="multiple"
                        show-search
                        option-filter-prop="label"
                        allow-clear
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
            <h2><prism-icon name="calendar" />{{ t('controls.dates') }}</h2>
            <div class="fields date-fields">
                <div>
                    <label for="example-date">{{ t('controls.deadline') }}</label>
                    <a-date-picker
                        id="example-date"
                        v-model:value="deadline"
                        v-bind="controlProps"
                        class="w-full"
                        value-format="YYYY-MM-DD"
                        :disabled-date="(date) => date.year() !== currentYear"
                        allow-clear
                    />
                </div>
                <div>
                    <label for="example-period">{{ t('controls.period') }}</label>
                    <a-range-picker
                        id="example-period"
                        v-model:value="dateRange"
                        class="w-full"
                        v-bind="controlProps"
                        value-format="YYYY-MM-DD"
                        allow-clear
                    />
                </div>
            </div>
            <p>{{ t('controls.dateHelp', { year: currentYear }) }}</p>
        </article>
        <article class="m-card">
            <h2><prism-icon name="mdi:layers-triple-outline" />{{ t('controls.hierarchy') }}</h2>
            <div class="fields">
                <div>
                    <label for="example-teams">{{ t('controls.teams') }}</label>
                    <a-tree-select
                        id="example-teams"
                        v-model:value="selectedTeamIds"
                        v-bind="controlProps"
                        class="w-full"
                        :tree-data="departmentOptions"
                        tree-checkable
                        tree-node-filter-prop="title"
                        allow-clear
                    />
                </div>
                <div>
                    <label for="example-city">{{ t('controls.city') }}</label>
                    <a-cascader
                        id="example-city"
                        v-model:value="selectedCityPath"
                        v-bind="controlProps"
                        class="w-full!"
                        :options="regionOptions"
                        :load-data="loadRegionCities"
                        allow-clear
                    />
                    <template v-for="region in regionOptions" :key="region.value">
                        <a-button
                            v-if="region.children?.length === 0"
                            type="link"
                            :disabled="locked"
                            @click="loadRegionCities([region])"
                            >{{ region.label }} · {{ t('ui.select.retry') }}</a-button
                        >
                    </template>
                </div>
            </div>
            <a-checkbox v-model:checked="shouldFailNextLoad">{{ t('controls.failLoad') }}</a-checkbox>
        </article>
        <article class="m-card">
            <h2><prism-icon name="icons" />{{ t('controls.tags') }}</h2>
            <div class="row">
                <label class="flex items-center gap-2"
                    ><a-switch
                        v-model:checked="isNotificationEnabled"
                        :size="compactSize"
                        :disabled="locked"
                        :aria-label="t('controls.notify')"
                    />{{ t('controls.notify') }}</label
                >
                <a-checkbox
                    :disabled="locked"
                    :checked="areAllTagsSelected"
                    :indeterminate="!areAllTagsSelected && !!selectedTags.length"
                    @change="setAllTagsSelected($event.target.checked)"
                    >{{ t('controls.allTags') }}</a-checkbox
                >
            </div>
            <div class="row">
                <a-tag
                    v-for="tag in selectedTags"
                    :key="tag"
                    :color="tag === 'interaction' ? 'processing' : tag === 'design' ? 'warning' : 'success'"
                    :closable="!isReadonly && !isDisabled"
                    @close="removeTag(tag)"
                    >{{ t(`controls.${tag}`) }}</a-tag
                >
                <a-button
                    type="text"
                    :size="controlSize"
                    :disabled="isDisabled || isReadonly || areAllTagsSelected"
                    @click="addMissingTag"
                    ><template #icon><prism-icon name="plus" size="sm" /></template>{{ t('controls.addTag') }}</a-button
                >
            </div>
        </article>
        <article class="m-card">
            <h2><prism-icon name="message" />{{ t('controls.dialogs') }}</h2>
            <div class="row">
                <a-button
                    type="primary"
                    :size="controlSize"
                    :disabled="isDisabled || isReadonly"
                    @click="openEditDialog"
                    >{{ t('controls.edit') }}</a-button
                >
                <a-button
                    type="primary"
                    danger
                    :size="controlSize"
                    :disabled="isDisabled || isReadonly || !taskTitle"
                    @click="isClearDialogOpen = true"
                    >{{ t('controls.clear') }}</a-button
                >
                <a-checkbox v-model:checked="shouldFailNextSubmit">{{ t('controls.fail') }}</a-checkbox>
            </div>
            <p role="status">{{ feedbackMessage }}</p>
        </article>
        <article class="m-card results">
            <div class="row toolbar">
                <h2><prism-icon name="grid" />{{ t('controls.results') }}</h2>
                <div class="row">
                    <label class="flex items-center gap-2"
                        ><a-switch v-model:checked="isBlocking" size="small" :aria-label="t('controls.blocking')" />{{
                            t('controls.blocking')
                        }}</label
                    >
                    <a-button size="small" :loading="isLoading" @click="refreshResults"
                        ><template #icon><prism-icon name="refresh" size="xs" /></template
                        >{{ t('controls.reload') }}</a-button
                    >
                </div>
            </div>
            <a-spin
                :spinning="isLoading"
                :delay="LOADING_DELAY_MS"
                :wrapper-class-name="isBlocking ? '' : 'nonblocking'"
                :tip="t('controls.loading')"
            >
                <div :inert="isLoading && isBlocking" :aria-busy="isLoading">
                    <div v-if="totalCount" class="row preview toolbar">
                        <span>{{
                            t('controls.range', {
                                from: (currentPage - 1) * pageSize + 1,
                                to: Math.min(currentPage * pageSize, totalCount),
                            })
                        }}</span>
                        <div class="row">
                            <a-button size="small" @click="totalCount = MOCK_RECENT_RESULT_COUNT">{{
                                t('controls.recent')
                            }}</a-button>
                            <a-button size="small" @click="totalCount = 0">{{ t('controls.none') }}</a-button>
                        </div>
                    </div>
                    <a-empty v-else :image="AEmpty.PRESENTED_IMAGE_SIMPLE" :description="t('controls.empty')">
                        <a-button type="text" size="small" @click="totalCount = MOCK_RESULT_COUNT">{{
                            t('controls.reset')
                        }}</a-button>
                    </a-empty>
                    <a-pagination
                        v-model:current="currentPage"
                        v-model:page-size="pageSize"
                        show-size-changer
                        :show-total="(count) => t('ui.pagination.total', { count })"
                        :total="totalCount"
                        :size="compactSize"
                        :disabled="isDisabled"
                    />
                </div>
            </a-spin>
        </article>
        <a-modal :open="isEditDialogOpen" :title="t('controls.editTask')" @cancel="closeEditDialog">
            <div class="fields">
                <div>
                    <label for="draft-title">{{ t('controls.task') }}</label>
                    <a-input
                        id="draft-title"
                        v-model:value="draftTitle"
                        autofocus
                        :max-length="TASK_TITLE_MAX_LENGTH"
                        @input="isUnsavedWarningVisible = false"
                    />
                </div>
                <div>
                    <label for="draft-priority">{{ t('controls.priority') }}</label>
                    <a-select
                        id="draft-priority"
                        v-model:value="draftPriority"
                        class="w-full"
                        :options="priorityOptions"
                        @change="isUnsavedWarningVisible = false"
                    />
                </div>
            </div>
            <p v-if="isUnsavedWarningVisible" role="alert">{{ t('controls.unsaved') }}</p>
            <template #footer>
                <div class="flex flex-wrap justify-end gap-2">
                    <a-button type="text" @click="isClearDialogOpen = true">{{ t('controls.clear') }}</a-button>
                    <a-button @click="isEditDialogOpen = false">{{ t('controls.discard') }}</a-button>
                    <a-button type="primary" :disabled="!draftTitle.trim()" @click="saveTaskDraft">{{
                        t('controls.save')
                    }}</a-button>
                </div>
            </template>
        </a-modal>
        <a-modal
            :open="isClearDialogOpen"
            :title="t('controls.confirmTitle')"
            :ok-text="t('controls.confirm')"
            :cancel-text="t('ui.cancel')"
            :ok-button-props="{ danger: true }"
            :confirm-loading="isSubmitting"
            @ok="requestTitleClear"
            @cancel="cancelClear"
        >
            <p>{{ t('controls.confirmMessage') }}</p>
            <p v-if="submitFailed" role="alert">{{ t('controls.retry') }}</p>
        </a-modal>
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

.date-fields {
    grid-template-columns: repeat(auto-fit, minmax(min(21em, 100%), 1fr));
}

.fields label[for] {
    display: block;
    font-size: var(--m-font-sm);
    margin-bottom: 6px;
    color: var(--m-secondary);
}

.row > .ant-tag,
h1 > .ant-tag {
    margin-inline-end: 0;
}

.nonblocking :deep(.ant-spin-blur) {
    pointer-events: auto;
}

.nonblocking :deep(.ant-spin-blur::after),
.nonblocking :deep(.ant-spin) {
    pointer-events: none;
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
