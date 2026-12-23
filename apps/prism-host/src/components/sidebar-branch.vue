<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue';
import { computed, ref, useId, watch } from 'vue';
import { PrismIcon, PrismModuleIcon, useLocalizedTitle } from '@prism/ui';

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

/** 切换分支展开状态；侧栏收起时同时请求展开侧栏并打开该分支。 */
function toggleBranch() {
    if (props.compact) {
        emit('expand');
    }
    isOpen.value = !isExpanded.value;
}

/** 仅在包含当前页的分支完成行高展开过渡后通知父菜单。 */
function handleTransitionEnd(event: TransitionEvent) {
    if (event.propertyName === 'grid-template-rows' && isExpanded.value && props.activeKey) {
        emit('opened');
    }
}
</script>

<template>
    <template v-if="item">
        <a-button
            type="text"
            class="menu-row"
            :class="{ 'active-branch': activeKey }"
            :aria-label="getLocalizedTitle(item)"
            :title="getLocalizedTitle(item)"
            :aria-expanded="isExpanded"
            :aria-controls="panelId"
            @click="toggleBranch"
        >
            <prism-module-icon :icon="item.icon ?? 'grid'" />
            <span>{{ getLocalizedTitle(item) }}</span>
            <prism-icon class="menu-arrow" name="right" size="xs" />
        </a-button>
        <div
            :id="panelId"
            class="branch-panel grid"
            :class="{ expanded: isExpanded }"
            :inert="!isExpanded"
            :aria-hidden="!isExpanded"
            @transitionend.self="handleTransitionEnd"
        >
            <div class="branch-content min-h-0 overflow-hidden"><slot /></div>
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
    border-left: 1px solid var(--m-line);
    margin-left: 19px;
    padding-left: 6px;
}
</style>
