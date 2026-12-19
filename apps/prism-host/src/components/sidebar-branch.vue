<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { SysUiIcon, SysUiModuleIcon, useLocalizedTitle } from '@prism/ui';

const props = defineProps<{
    item?: { title: string; titleEn?: string; icon?: string };
    activeKey?: string;
    compact?: boolean;
}>();
const emit = defineEmits<{ expand: []; opened: [] }>();
const getLocalizedTitle = useLocalizedTitle();
const panelId = useId();
const isOpen = ref(false);
const isExpanded = computed(() => isOpen.value && !props.compact);

// 选中子页（含深链、搜索、前进后退）时展开祖先；其他分支保留用户选择。
watch(
    () => props.activeKey,
    (key) => {
        if (key) {
            isOpen.value = true;
        }
    },
    { immediate: true },
);

function toggleBranch() {
    if (props.compact) {
        emit('expand');
    }
    isOpen.value = !isExpanded.value;
}

function handleTransitionEnd(event: TransitionEvent) {
    if (event.propertyName === 'grid-template-rows' && isExpanded.value && props.activeKey) {
        emit('opened');
    }
}
</script>

<template>
    <template v-if="item">
        <button
            type="button"
            class="menu-row"
            :class="{ 'active-branch': activeKey }"
            :aria-label="getLocalizedTitle(item)"
            :title="getLocalizedTitle(item)"
            :aria-expanded="isExpanded"
            :aria-controls="panelId"
            @click="toggleBranch"
        >
            <sys-ui-module-icon :icon="item.icon ?? 'grid'" />
            <span>{{ getLocalizedTitle(item) }}</span>
            <sys-ui-icon class="menu-arrow" name="right" size="xs" />
        </button>
        <div
            :id="panelId"
            class="branch-panel"
            :class="{ expanded: isExpanded }"
            :inert="!isExpanded"
            :aria-hidden="!isExpanded"
            @transitionend.self="handleTransitionEnd"
        >
            <div class="branch-content"><slot /></div>
        </div>
    </template>
    <slot v-else />
</template>

<style scoped lang="scss">
.menu-arrow {
    margin-left: auto;
    transition: transform var(--m-motion-normal) var(--m-ease-standard);
}

[aria-expanded='true'] .menu-arrow {
    transform: rotate(90deg);
}

.branch-panel {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transform: translateY(-4px);
    transition:
        grid-template-rows var(--m-motion-slow) var(--m-ease-out),
        transform var(--m-motion-normal) var(--m-ease-out),
        opacity var(--m-motion-normal) var(--m-ease-standard);
}

.branch-panel.expanded {
    grid-template-rows: 1fr;
    opacity: 1;
    transform: translateY(0);
}

.branch-content {
    min-height: 0;
    overflow: hidden;
    border-left: 1px solid var(--m-line);
    margin-left: 19px;
    padding-left: 6px;
}
</style>
