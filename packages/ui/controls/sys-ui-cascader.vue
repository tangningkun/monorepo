<script setup lang="ts">
import { useI18n, useOptionLabel } from '../i18n';
import { computed, shallowRef } from 'vue';
import {
    choosePath,
    moveBranch,
    pathId,
    selectedPaths,
    tracePath,
    type Branch,
    type CascaderValue,
} from '../core/hierarchy';
import type { ControlEvents, ControlProps, LoadChildren, Option, OptionKey } from '../core/types';
import { useHierarchy } from '../foundation/hierarchy';
import { useControlModel } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
defineOptions({ inheritAttrs: false });
const props = defineProps<
    ControlProps<CascaderValue> & {
        options: readonly Option[];
        multiple?: boolean;
        loadChildren?: LoadChildren;
        placeholder?: string;
    }
>();
const emit = defineEmits<
    ControlEvents<CascaderValue> & {
        'open-change': [visible: boolean];
        'path-change': [path: OptionKey[]];
        'load-error': [error: unknown, option: Option, path: OptionKey[]];
        clear: [];
    }
>();
const { value: selectedValue, commit } = useControlModel<CascaderValue>(props, [], emit);
const {
    open: isPanelOpen,
    anchor: anchorRef,
    panel: panelRef,
    toggle: togglePanel,
    close: closePanel,
    trigger: triggerRef,
    focus,
    active: activeNodeId,
    id: panelId,
    itemId: getNodeId,
    navigationKey: getNavigationKey,
    roots: rootNodes,
    pending: pendingLoads,
    failed: failedLoads,
    cancel: cancelPendingLoads,
    load: loadNodeChildren,
} = useHierarchy(props, handleOpenChange, (error, option, path) => emit('load-error', error, option, path));
const selectedOptionPaths = computed(() => selectedPaths(selectedValue.value));
const selectedPathIds = computed(() => new Set(selectedOptionPaths.value.map(pathId)));
const getOptionLabel = useOptionLabel();
const selectedLabel = computed(() =>
    selectedOptionPaths.value
        .map((path) => {
            const trail = tracePath(rootNodes.value, path);
            return path.map((key, index) => getOptionLabel(trail[index]?.option, key)).join(' / ');
        })
        .join(t('ui.select.separator')),
);
const expandedPath = shallowRef<OptionKey[]>([]);
const parentNodes = computed(() => tracePath(rootNodes.value, expandedPath.value));
const optionColumns = computed(() => [rootNodes.value, ...parentNodes.value.map((node) => node.children ?? [])]);

function handleOpenChange(isOpen: boolean) {
    expandedPath.value = [];
    activeNodeId.value = undefined;
    if (isOpen) {
        const trail = tracePath(rootNodes.value, selectedOptionPaths.value[0] ?? []);
        const lastNode = trail[trail.length - 1];
        if (lastNode && trail.every((node) => !node.option.disabled)) {
            expandedPath.value = lastNode.path.slice(0, -1);
            activeNodeId.value = lastNode.id;
        } else {
            activeNodeId.value = moveBranch(rootNodes.value, undefined, 'Home')?.id;
        }
    }
    emit('open-change', isOpen);
}

async function selectNode(node: Branch) {
    if (node.option.disabled || !isPanelOpen.value || pendingLoads.has(node.id)) {
        return;
    }
    cancelPendingLoads();
    activeNodeId.value = node.id;
    expandedPath.value = node.path.slice(0, -1);
    emit('path-change', [...node.path]);
    if (node.children?.length === 0) {
        commit(choosePath(selectedValue.value, node, !!props.multiple));
        if (!props.multiple) {
            closePanel(true);
        }
        return;
    }
    if (!node.children) {
        const result = await loadNodeChildren(node);
        if (!result?.length || !isPanelOpen.value || activeNodeId.value !== node.id) {
            return;
        }
    }
    expandedPath.value = node.path;
    activeNodeId.value = moveBranch(optionColumns.value[node.path.length], undefined, 'Home')?.id;
}

function handleKeydown(event: KeyboardEvent) {
    const key = getNavigationKey(event);
    if (!key) {
        return;
    }
    const level = expandedPath.value.length;
    const column = optionColumns.value[level];
    const node = column.find((row) => row.id === activeNodeId.value);
    if (key === 'ArrowLeft') {
        cancelPendingLoads();
        if (level) {
            activeNodeId.value = parentNodes.value[level - 1].id;
            expandedPath.value = expandedPath.value.slice(0, -1);
            emit('path-change', [...expandedPath.value]);
        }
    } else if (key === 'ArrowRight' || key === 'Enter' || key === ' ') {
        if (node && (key !== 'ArrowRight' || node.children?.length !== 0)) {
            void selectNode(node);
        }
    } else {
        const next = moveBranch(column, activeNodeId.value, key);
        if (next && next.id !== activeNodeId.value) {
            cancelPendingLoads();
            activeNodeId.value = next.id;
        }
    }
}

function clearSelection() {
    if (selectedOptionPaths.value.length && commit([])) {
        emit('clear');
        closePanel();
        focus();
    }
}
defineExpose({ focus });
</script>

<template>
    <div ref="anchorRef" class="sys-ui-field" :data-size="size" :data-disabled="disabled">
        <button
            v-bind="$attrs"
            ref="triggerRef"
            class="sys-ui-trigger"
            type="button"
            role="combobox"
            aria-haspopup="tree"
            :disabled="disabled"
            :aria-readonly="readonly"
            :aria-expanded="isPanelOpen"
            :aria-controls="isPanelOpen ? panelId : undefined"
            :aria-activedescendant="isPanelOpen && activeNodeId ? getNodeId(activeNodeId) : undefined"
            @click="togglePanel"
            @keydown="handleKeydown"
            @focus="emit('focus', $event)"
            @blur="emit('blur', $event)"
        >
            <span :class="{ placeholder: !selectedOptionPaths.length }" :title="selectedLabel">{{
                selectedOptionPaths.length ? selectedLabel : (placeholder ?? t('ui.select.placeholder'))
            }}</span>
            <sys-ui-icon :name="isPanelOpen ? 'down' : 'right'" size="sm" />
        </button>
        <button
            v-if="clearable && selectedOptionPaths.length && !disabled && !readonly"
            class="sys-ui-clear"
            type="button"
            :aria-label="t('ui.select.clear')"
            @mousedown.prevent
            @click="clearSelection"
        >
            <sys-ui-icon name="close" size="xs" />
        </button>
        <div
            v-if="isPanelOpen"
            :id="panelId"
            ref="panelRef"
            class="sys-ui-panel"
            role="tree"
            :aria-label="t('ui.select.cascader')"
            :aria-multiselectable="multiple"
            @mousedown.prevent
        >
            <div v-if="!rootNodes.length" class="empty" role="status">
                <slot name="empty">{{ t('ui.select.empty') }}</slot>
            </div>
            <div v-else class="columns" role="presentation">
                <div v-for="(column, index) in optionColumns" :key="index" class="column" role="presentation">
                    <div
                        v-for="node in column"
                        :id="getNodeId(node.id)"
                        :key="node.id"
                        role="treeitem"
                        class="branch"
                        :aria-level="index + 1"
                        :aria-posinset="node.position"
                        :aria-setsize="node.size"
                        :aria-disabled="!!node.option.disabled"
                        :aria-expanded="node.children?.length === 0 ? undefined : parentNodes[index]?.id === node.id"
                        :aria-selected="node.children?.length === 0 ? selectedPathIds.has(node.id) : undefined"
                        :aria-busy="pendingLoads.has(node.id)"
                        :data-active="node.id === activeNodeId"
                        @click="selectNode(node)"
                    >
                        <span class="label"
                            ><slot
                                name="option"
                                :option="node.option"
                                :path="[...node.path]"
                                :selected="selectedPathIds.has(node.id)"
                                :expanded="parentNodes[index]?.id === node.id"
                                :loading="pendingLoads.has(node.id)"
                                :label="getOptionLabel(node.option)"
                                >{{ getOptionLabel(node.option) }}</slot
                            ></span
                        >
                        <span v-if="pendingLoads.has(node.id)" class="hint" role="status">{{ t('ui.loading') }}</span>
                        <span v-else-if="failedLoads.has(node.id)" class="retry" role="alert">{{
                            t('ui.select.retry')
                        }}</span>
                        <sys-ui-icon v-else-if="node.children?.length !== 0" name="right" size="sm" />
                        <sys-ui-icon v-else-if="selectedPathIds.has(node.id)" name="check" size="sm" />
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use './hierarchy';

.columns {
    display: flex;
    width: max-content;
    min-width: 100%;
}

.column {
    flex: 1;
    min-width: 128px;
    max-width: 240px;

    & + & {
        margin-inline-start: 4px;
        padding-inline-start: 4px;
        border-inline-start: 1px solid var(--m-line);
    }
}

.branch[aria-expanded='true'] {
    background: var(--m-soft);
    color: var(--m-primary);
}
</style>
