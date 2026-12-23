<script setup lang="ts">
import { computed, ref } from 'vue';
import { CheckboxGroup as ACheckboxGroup, Progress as AProgress } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言返回归档资料名称和容量提示。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const QUOTA_GB = 80;
const USED_GB = 20;
const archives = computed(() => [
    { value: 'logs', label: getLabel('日志', 'Logs'), sizeGb: 10 },
    { value: 'images', label: getLabel('图片', 'Images'), sizeGb: 20 },
    { value: 'attachments', label: getLabel('附件', 'Attachments'), sizeGb: 50 },
]);
const selectedIds = ref<string[]>(['logs']);
const options = computed(() =>
    archives.value.map(({ value, label, sizeGb }) => ({ value, label: `${label} · ${sizeGb} GB` })),
);
const totalGb = computed(() =>
    archives.value.reduce(
        (total, item) => (selectedIds.value.includes(item.value) ? total + item.sizeGb : total),
        USED_GB,
    ),
);
const remainingGb = computed(() => QUOTA_GB - totalGb.value);
const percent = computed(() => Math.min(100, (totalGb.value / QUOTA_GB) * 100));
const usage = computed(() => `${totalGb.value} / ${QUOTA_GB} GB`);
</script>

<template>
    <div class="flex w-full flex-wrap items-center gap-4 wrap-anywhere">
        <a-progress
            type="dashboard"
            class="motion-reduce:[&_path]:transition-none!"
            :gap-degree="90"
            :percent="percent"
            :aria-label="getLabel('预计用量', 'Projected usage')"
            :aria-valuenow="percent"
            :aria-valuetext="usage"
            :status="remainingGb < 0 ? 'exception' : 'normal'"
        >
            <template #format>{{ percent }}%</template>
        </a-progress>
        <div class="grid min-w-0 flex-[1_1_14rem] gap-2">
            <strong>{{ getLabel('已使用', 'Already used') }} · {{ USED_GB }} GB</strong>
            <a-checkbox-group
                v-model:value="selectedIds"
                class="flex! flex-wrap gap-2"
                role="group"
                :aria-label="getLabel('待归档资料', 'Data to archive')"
                :options="options"
            />
            <output class="tabular-nums" :class="{ 'text-(--m-negative)': remainingGb < 0 }">
                {{ usage }} ·
                <template v-if="remainingGb < 0"
                    >{{ getLabel('超出配额', 'Over quota by') }} {{ -remainingGb }} GB</template
                >
                <template v-else-if="!remainingGb">{{ getLabel('已用满', 'At capacity') }}</template>
                <template v-else>{{ getLabel('剩余', 'Remaining') }} {{ remainingGb }} GB</template>
            </output>
        </div>
    </div>
</template>
