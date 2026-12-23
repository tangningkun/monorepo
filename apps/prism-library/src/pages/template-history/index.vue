<script setup lang="ts">
import { computed, onActivated, onDeactivated, onScopeDispose, ref, useId, watch } from 'vue';
import {
    Alert as AAlert,
    Button as AButton,
    Descriptions as ADescriptions,
    DescriptionsItem as ADescriptionsItem,
    Empty as AEmpty,
    RangePicker as ARangePicker,
    Select as ASelect,
    Spin as ASpin,
    Timeline as ATimeline,
    TimelineItem as ATimelineItem,
} from 'ant-design-vue';
import { useI18n } from '@prism/ui';
import PrismTemplateHeading from '@/components/template-heading.vue';
import { useSampleRequest } from '@/components/sample-request';

type Value = string | number | boolean | null;
type Action = 'created' | 'updated';
type Change = { id: string; at: string; action: Action; operator: string; before: Value; after: Value };
interface RecordSample {
    id: string;
    name: string;
    quantity: number;
    approved: boolean;
    note: string | null;
    changes: Change[];
}
const samples: RecordSample[] = [
    {
        id: 'H-101',
        name: 'Atlas',
        quantity: 0,
        approved: false,
        note: null,
        changes: [
            { id: 'a1', at: '2026-12-01 09:15', action: 'created', operator: 'Maya', before: null, after: 0 },
            { id: 'a2', at: '2026-12-03 15:45', action: 'updated', operator: 'Sam', before: true, after: false },
        ],
    },
    {
        id: 'H-102',
        name: 'Beacon',
        quantity: 8,
        approved: true,
        note: 'B-08',
        changes: [{ id: 'b1', at: '2026-12-02 10:30', action: 'updated', operator: 'Leo', before: 3, after: 8 }],
    },
    { id: 'H-103', name: 'Cedar', quantity: 12, approved: false, note: null, changes: [] },
];
const { locale } = useI18n();
/** 本地化记录和筛选文案，不更改日期或操作键。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const { failNext, wait } = useSampleRequest();
const recordId = useId();
const actionId = useId();
const selection = ref(samples[0].id);
const active = computed(() => samples.find(({ id }) => id === selection.value));
const action = ref<Action>();
const dates = ref<[string, string]>();
const timeline = ref<Change[]>();
const busy = ref(false);
const failed = ref(false);
let current: AbortController | undefined;
const actions = computed(() => ({ created: label('新建', 'Created'), updated: label('修改', 'Updated') }));
const matches = computed(() =>
    timeline.value?.filter((entry) => {
        const day = entry.at.slice(0, 10);
        return (
            (!action.value || entry.action === action.value) &&
            (!dates.value?.length || (day >= dates.value[0] && day <= dates.value[1]))
        );
    }),
);

/** 明确区分缺失项、布尔否和数字零。 */
function display(value: Value) {
    if (value === null) {
        return label('未填写', 'Not provided');
    }
    return typeof value === 'boolean' ? (value ? label('是', 'Yes') : label('否', 'No')) : String(value);
}

/** 中止旧记录的历史任务，并重置其加载状态。 */
function cancel() {
    current?.abort();
    current = undefined;
    busy.value = false;
}

/** 基础详情同步切换，历史只写回仍与所选记录相符的读取。 */
async function read(sample: RecordSample) {
    cancel();
    const controller = (current = new AbortController());
    timeline.value = undefined;
    failed.value = false;
    busy.value = true;
    try {
        await wait(controller.signal, sample.id === 'H-101' ? 900 : 180);
        timeline.value = [...sample.changes].sort(
            (left, right) => right.at.localeCompare(left.at) || left.id.localeCompare(right.id),
        );
    } catch {
        if (!controller.signal.aborted) {
            failed.value = true;
        }
    } finally {
        if (current === controller) {
            current = undefined;
            busy.value = false;
        }
    }
}

/** 只重置展示过滤，不重读同一条记录的时间线。 */
function clearFilters() {
    action.value = undefined;
    dates.value = undefined;
}

watch(
    active,
    (sample) => {
        clearFilters();
        if (sample) {
            void read(sample);
        } else {
            cancel();
            timeline.value = undefined;
            failed.value = false;
        }
    },
    { immediate: true, flush: 'sync' },
);
onDeactivated(cancel);
onScopeDispose(cancel);
onActivated(() => {
    if (active.value && !timeline.value && !failed.value && !busy.value) {
        void read(active.value);
    }
});

/** 还原首条记录；已在该记录上时主动重读一次。 */
function restore() {
    failNext.value = false;
    clearFilters();
    if (selection.value === samples[0].id) {
        void read(samples[0]);
    } else {
        selection.value = samples[0].id;
    }
}
</script>

<template>
    <article id="template-history" class="grid min-w-0 gap-4">
        <prism-template-heading
            v-model:fail-next="failNext"
            :title="label('详情与记录', 'Details and history')"
            :description="
                label(
                    '切换本地记录，按操作类型和日期核对变更前后的值。',
                    'Switch between local records, then compare changes by operation and date.',
                )
            "
            @reset="restore"
        />
        <section v-if="active" class="m-card grid min-w-0 gap-3 p-4">
            <div class="grid max-w-75 gap-1">
                <label :for="recordId">{{ label('选择记录', 'Choose record') }}</label>
                <a-select
                    :id="recordId"
                    v-model:value="selection"
                    class="w-full"
                    :options="samples.map(({ id, name }) => ({ value: id, label: `${id} · ${name}` }))"
                />
            </div>
            <h2 class="m-title wrap-anywhere">{{ active.id }} · {{ active.name }}</h2>
            <a-descriptions :column="1" bordered size="small">
                <a-descriptions-item :label="label('数量', 'Quantity')">{{
                    display(active.quantity)
                }}</a-descriptions-item>
                <a-descriptions-item :label="label('已批准', 'Approved')">{{
                    display(active.approved)
                }}</a-descriptions-item>
                <a-descriptions-item :label="label('备注', 'Note')">{{ display(active.note) }}</a-descriptions-item>
            </a-descriptions>
        </section>
        <section v-if="active" class="m-card grid min-w-0 gap-3 p-4" :aria-label="label('变更记录', 'Change history')">
            <h2 class="m-title">{{ label('变更记录', 'Change history') }}</h2>
            <div class="flex min-w-0 flex-wrap items-center gap-2">
                <label :for="actionId" class="sr-only">{{ label('操作类型', 'Operation type') }}</label>
                <a-select
                    :id="actionId"
                    v-model:value="action"
                    class="w-full max-w-50"
                    allow-clear
                    :placeholder="label('所有操作', 'All operations')"
                    :options="Object.entries(actions).map(([value, text]) => ({ value, label: text }))"
                />
                <a-range-picker
                    v-model:value="dates"
                    class="w-full max-w-80"
                    value-format="YYYY-MM-DD"
                    :placeholder="[label('起始日期', 'Start date'), label('截止日期', 'End date')]"
                />
                <a-button @click="clearFilters">{{ label('清除过滤', 'Clear filters') }}</a-button>
            </div>
            <p v-if="busy" role="status" class="inline-flex items-center gap-2">
                <a-spin size="small" />{{ label('正在读取历史', 'Loading history') }}
            </p>
            <a-alert
                v-else-if="failed"
                type="error"
                show-icon
                :message="label('历史读取失败', 'Could not load history')"
            >
                <template #action
                    ><a-button size="small" @click="read(active)">{{
                        label('重试历史', 'Retry history')
                    }}</a-button></template
                >
            </a-alert>
            <a-empty
                v-else-if="timeline && !timeline.length"
                :description="label('此记录没有历史', 'This record has no history')"
            />
            <a-empty
                v-else-if="matches && !matches.length"
                :description="label('没有匹配的历史', 'No matching history')"
            />
            <a-timeline v-else-if="matches" class="pt-2 wrap-anywhere">
                <a-timeline-item v-for="entry in matches" :key="entry.id">
                    <p>
                        <time :datetime="entry.at.replace(' ', 'T')">{{ entry.at }}</time> · {{ entry.operator }} ·
                        {{ actions[entry.action] }}
                    </p>
                    <dl class="grid gap-1">
                        <div>
                            <dt class="inline font-semibold">{{ label('变更前：', 'Before: ') }}</dt>
                            <dd class="inline">{{ display(entry.before) }}</dd>
                        </div>
                        <div>
                            <dt class="inline font-semibold">{{ label('变更后：', 'After: ') }}</dt>
                            <dd class="inline">{{ display(entry.after) }}</dd>
                        </div>
                    </dl>
                </a-timeline-item>
            </a-timeline>
        </section>
    </article>
</template>
