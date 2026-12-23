<script setup lang="ts">
import { ref } from 'vue';
import { Step as AStep, Steps as ASteps } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 返回当前语言的运单节点名称或记录内容。 */
const getLabel = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const selectedStep = ref(1);

/** 将回车或空格交给 Ant 可选节点的点击逻辑，禁用节点不参与跳转。 */
function handleStepKeydown(event: KeyboardEvent) {
    if (event.target instanceof HTMLElement && event.target.matches('[role="button"]')) {
        event.target.click();
    }
}
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3 wrap-anywhere">
        <strong>SH-031 · {{ getLabel('运输中，尚未签收', 'In transit, awaiting signature') }}</strong>
        <a-steps
            v-model:current="selectedStep"
            class="shipment-steps motion-reduce:**:transition-none! motion-reduce:[&_*::before]:transition-none!"
            type="navigation"
            size="small"
            @keydown.enter.prevent="handleStepKeydown"
            @keydown.space.prevent="handleStepKeydown"
        >
            <a-step
                :title="getLabel('揽收', 'Pickup')"
                status="finish"
                :aria-current="selectedStep === 0 ? 'step' : undefined"
            />
            <a-step
                :title="getLabel('运输', 'Transit')"
                status="process"
                :aria-current="selectedStep === 1 ? 'step' : undefined"
            />
            <a-step :title="getLabel('签收', 'Delivery')" status="wait" disabled />
        </a-steps>
        <output class="rounded-lg bg-(--m-soft) p-3">
            <template v-if="selectedStep === 0"
                >08:10 · {{ getLabel('杭州仓已揽收', 'Collected at Hangzhou warehouse') }}</template
            >
            <template v-else>13:20 · {{ getLabel('已抵达上海转运中心', 'Arrived at Shanghai hub') }}</template>
        </output>
    </div>
</template>

<style scoped lang="scss">
.shipment-steps :deep(.ant-steps-item-container:focus-visible) {
    outline: 2px solid var(--m-primary);
    outline-offset: 2px;
}
</style>
