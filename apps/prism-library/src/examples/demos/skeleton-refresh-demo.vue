<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, ref } from 'vue';
import { Alert as AAlert, Button as AButton, Skeleton as ASkeleton } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const pendingCount = ref<number>();
const isLoading = ref(false);
const hasFailed = ref(false);
const isFirstRead = computed(() => pendingCount.value === undefined);
let timer: ReturnType<typeof setTimeout>;

/** 按当前语言选择待审申请数量和加载进度的文案。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const action = computed(() => {
    if (isFirstRead.value) {
        return label('读取待审数量', 'Load pending count');
    }
    return hasFailed.value ? label('重试刷新', 'Retry refresh') : label('刷新数量', 'Refresh count');
});

/** 模拟首次返回 0、之后每次成功刷新增加一条申请。读取中忽略重复操作，失败时不改写上次结果。 */
function loadCount(shouldFail: boolean) {
    if (isLoading.value) {
        return;
    }
    isLoading.value = true;
    hasFailed.value = false;
    timer = setTimeout(() => {
        if (!shouldFail) {
            pendingCount.value = pendingCount.value === undefined ? 0 : pendingCount.value + 1;
        }
        hasFailed.value = shouldFail;
        isLoading.value = false;
    }, 1000);
}

/** 离开示例时终止计时，恢复读取操作并保留最近一次成功的数量。 */
function cancelRead() {
    clearTimeout(timer);
    isLoading.value = false;
}

onDeactivated(cancelRead);
onBeforeUnmount(cancelRead);
</script>

<template>
    <div class="grid w-full grid-cols-1 gap-3">
        <div class="flex flex-wrap gap-2">
            <a-button type="primary" :disabled="isLoading" @click="loadCount(false)">{{ action }}</a-button>
            <a-button v-if="!isFirstRead" :disabled="isLoading" @click="loadCount(true)">{{
                label('模拟刷新失败', 'Fail refresh')
            }}</a-button>
        </div>
        <div role="status">
            <template v-if="isLoading && isFirstRead">{{ label('正在读取申请…', 'Loading requests…') }}</template>
            <template v-else-if="isLoading">{{
                label('正在刷新，仍显示上次结果。', 'Refreshing. The previous count is still shown.')
            }}</template>
            <template v-else-if="isFirstRead">{{ label('尚未读取申请。', 'Requests not loaded yet.') }}</template>
            <span v-else-if="!hasFailed" class="sr-only">{{
                label(`已更新，当前有 ${pendingCount} 条待审申请。`, `Updated. Pending requests: ${pendingCount}.`)
            }}</span>
        </div>
        <div v-if="isLoading || !isFirstRead" :aria-busy="isLoading">
            <div :aria-hidden="isFirstRead">
                <a-skeleton :loading="isFirstRead" :title="{ width: '40%' }" :paragraph="false">
                    <strong>{{ label('待审申请：', 'Pending requests: ') }}{{ pendingCount }}</strong>
                </a-skeleton>
            </div>
        </div>
        <a-alert
            v-if="hasFailed"
            type="error"
            show-icon
            :message="
                label(
                    '刷新失败，仍显示上次结果。请重试。',
                    'Refresh failed. The previous count is still shown. Try again.',
                )
            "
        />
    </div>
</template>
