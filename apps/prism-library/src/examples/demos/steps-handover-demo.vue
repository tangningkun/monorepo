<script setup lang="ts">
import { computed, ref } from 'vue';
import { Checkbox as ACheckbox, Step as AStep, Steps as ASteps } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 返回当前语言的迁移条件和交接提示。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const checks = computed(() => [
    { id: 'backup', title: getLabel('源库备份', 'Backup'), check: getLabel('备份可恢复', 'Backup can be restored') },
    {
        id: 'verify',
        title: getLabel('目标库校验', 'Verification'),
        check: getLabel('记录数一致', 'Record counts match'),
    },
    {
        id: 'accept',
        title: getLabel('业务验收', 'Acceptance'),
        check: getLabel('抽样核对通过', 'Sample checks passed'),
    },
]);
const confirmedCount = ref(0);
const isComplete = computed(() => confirmedCount.value === checks.value.length);

/** 仅允许确认下一项；撤销某项时，其后的所有确认一并失效。 */
function handleCheckChange(index: number) {
    confirmedCount.value = index === confirmedCount.value ? index + 1 : index;
}
</script>

<template>
    <div class="w-full wrap-anywhere motion-reduce:**:transition-none! motion-reduce:[&_*::after]:transition-none!">
        <a-steps
            direction="vertical"
            progress-dot
            :current="Math.min(confirmedCount, checks.length - 1)"
            :status="isComplete ? 'finish' : 'process'"
        >
            <a-step v-for="(item, index) in checks" :key="item.id" :title="item.title" disabled>
                <template #description>
                    <a-checkbox
                        :checked="index < confirmedCount"
                        :disabled="index > confirmedCount"
                        @change="handleCheckChange(index)"
                    >
                        {{ item.check }}
                    </a-checkbox>
                </template>
            </a-step>
        </a-steps>
        <output>
            {{ confirmedCount }} / {{ checks.length }} ·
            {{ isComplete ? getLabel('可以切换流量', 'Ready for cutover') : getLabel('等待核对', 'Checks pending') }}
        </output>
    </div>
</template>
