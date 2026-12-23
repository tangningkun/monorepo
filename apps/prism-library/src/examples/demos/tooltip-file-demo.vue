<script setup lang="ts">
import { computed, onDeactivated, ref, useId } from 'vue';
import { Button as AButton, Tooltip as ATooltip } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
const isOpen = ref(false);
const tooltipId = useId();
const filename = computed(
    () =>
        `${locale.value === 'en' ? 'Release_notes' : '发布说明'}_PRISM_Enterprise_2026Q4_DesktopAndMobileCompatibility_20261222_v3.12.4.pdf`,
);

/** 仅在提示打开时消费 Esc；提示本身不可聚焦，焦点保留在文件按钮上。 */
function handleFileEscape(event: KeyboardEvent) {
    if (!isOpen.value) {
        return;
    }
    event.stopPropagation();
    isOpen.value = false;
}
onDeactivated(() => {
    isOpen.value = false;
});
</script>

<template>
    <div class="relative flex w-full max-w-sm items-center gap-2" @keydown.esc="handleFileEscape">
        <prism-icon class="text-(--m-primary)" name="file-text" />
        <a-tooltip
            v-model:open="isOpen"
            trigger="click"
            placement="bottomLeft"
            destroy-tooltip-on-hide
            :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
            :overlay-style="{ maxWidth: 'min(20rem, 80vw)' }"
            :overlay-inner-style="{ overflowWrap: 'anywhere' }"
        >
            <template #title
                ><span :id="tooltipId">{{ filename }}</span></template
            >
            <a-button
                class="min-w-0 flex-1"
                :aria-label="locale === 'en' ? 'Full filename' : '完整文件名'"
                :aria-expanded="isOpen"
                :aria-describedby="isOpen ? tooltipId : undefined"
                @blur="isOpen = false"
            >
                <span class="block! truncate">{{ filename }}</span>
            </a-button>
        </a-tooltip>
        <span class="shrink-0 text-(--m-secondary)">2.8 MB</span>
    </div>
</template>
