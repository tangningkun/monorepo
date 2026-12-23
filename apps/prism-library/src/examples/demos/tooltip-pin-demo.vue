<script setup lang="ts">
import { computed, ref } from 'vue';
import { Button as AButton, Tooltip as ATooltip } from 'ant-design-vue';
import { PrismIcon, useI18n, useTooltipOpen } from '@prism/ui';

const { locale } = useI18n();
const toolbarRef = ref<HTMLElement>();
const isOpen = useTooltipOpen(toolbarRef);
const isPinned = ref(false);
/** 按当前语言显示置顶操作与状态。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const action = computed(() => (isPinned.value ? label('取消置顶', 'Unpin report') : label('置顶周报', 'Pin report')));
</script>

<template>
    <div ref="toolbarRef" class="relative flex flex-wrap items-center gap-3">
        <strong>{{ label('项目周报 · 第 51 周', 'Project digest · W51') }}</strong>
        <a-tooltip
            v-model:open="isOpen"
            :title="action"
            :trigger="['hover', 'focus']"
            :mouse-enter-delay="0"
            destroy-tooltip-on-hide
            :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
        >
            <a-button
                class="inline-flex! items-center justify-center"
                :aria-label="label('置顶周报', 'Pin report')"
                :aria-pressed="isPinned"
                :type="isPinned ? 'primary' : 'default'"
                @click="isPinned = !isPinned"
            >
                <template #icon><prism-icon :name="isPinned ? 'unpin' : 'pin'" /></template>
            </a-button>
        </a-tooltip>
        <output class="text-(--m-secondary)">{{
            isPinned ? label('已置顶', 'Pinned') : label('未置顶', 'Not pinned')
        }}</output>
    </div>
</template>
