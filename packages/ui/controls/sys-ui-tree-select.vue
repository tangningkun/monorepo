<script setup lang="ts">
import { useI18n, useOptionLabel } from '../i18n';
import { computed, shallowReactive } from 'vue';
import {
    moveBranch,
    pathId,
    tracePath,
    treeSelection,
    visibleTree,
    type Branch,
    type TreeSelectValue,
} from '../core/hierarchy';
import type { ControlEvents, ControlProps, LoadChildren, Option, OptionKey } from '../core/types';
import { useHierarchy } from '../foundation/hierarchy';
import { useControlModel } from '../foundation/model';
import SysUiIcon from '../sys-ui-icon.vue';

const { t } = useI18n();
defineOptions({ inheritAttrs: false });
const props = withDefaults(
    defineProps<
        ControlProps<TreeSelectValue> & {
            options: readonly Option[];
            multiple?: boolean;
            checkStrictly?: boolean;
            loadChildren?: LoadChildren;
            placeholder?: string;
        }
    >(),
    { checkStrictly: true },
);
const emit = defineEmits<
    ControlEvents<TreeSelectValue> & {
        'open-change': [visible: boolean];
        'load-error': [error: unknown, option: Option, path: OptionKey[]];
        expand: [option: Option, expanded: boolean, path: OptionKey[]];
        clear: [];
    }
>();
const { value: selectedValue, commit } = useControlModel<TreeSelectValue>(props, props.multiple ? [] : null, emit);
const {
    open: isPanelOpen,
    anchor: anchorRef,
    panel: panelRef,
    toggle: togglePanel,
    close: closePanel,
    trigger: triggerRef,
    focus,
    active: activeNodeId,
    id: treeId,
    itemId: getNodeId,
    navigationKey: getNavigationKey,
    roots: rootNodes,
    pending: pendingLoads,
    failed: failedLoads,
    cancel: cancelPendingLoads,
    load: loadNodeChildren,
} = useHierarchy(props, handleOpenChange, (error, option, path) => emit('load-error', error, option, path));
const expandedNodeIds = shallowReactive(new Set<string>());
const visibleNodes = computed(() => visibleTree(rootNodes.value, expandedNodeIds));
const selectedKeys = computed(() =>
    Array.isArray(selectedValue.value)
        ? selectedValue.value
        : selectedValue.value === null
          ? []
          : [selectedValue.value],
);
const isLinkedSelection = computed(() => !!props.multiple && !props.checkStrictly);
const selectionState = computed(() => treeSelection(rootNodes.value, selectedKeys.value, isLinkedSelection.value));
const getOptionLabel = useOptionLabel();
const selectedLabel = computed(() =>
    selectedKeys.value
        .map((key) => getOptionLabel(selectionState.value.nodes.get(key)?.option, key))
        .join(t('ui.select.separator')),
);

function handleOpenChange(isOpen: boolean) {
    expandedNodeIds.clear();
    activeNodeId.value = undefined;
    if (isOpen) {
        for (const key of selectedKeys.value) {
            const node = selectionState.value.nodes.get(key);
            if (node) {
                const trail = tracePath(rootNodes.value, node.path);
                if (trail.every((item) => !item.option.disabled)) {
                    trail.slice(0, -1).forEach((item) => expandedNodeIds.add(item.id));
                    activeNodeId.value = node.id;
                    break;
                }
            }
        }
        activeNodeId.value ??= moveBranch(visibleNodes.value, undefined, 'Home')?.id;
    }
    emit('open-change', isOpen);
}

function setNodeExpanded(node: Branch, shouldExpand: boolean) {
    if (node.option.disabled || node.children?.length === 0 || !isPanelOpen.value) {
        return;
    }
    activeNodeId.value = node.id;
    if (shouldExpand !== expandedNodeIds.has(node.id)) {
        if (shouldExpand) {
            expandedNodeIds.add(node.id);
        } else {
            visibleTree([node], expandedNodeIds).forEach((entry) => expandedNodeIds.delete(entry.id));
            cancelPendingLoads(node.path);
        }
        emit('expand', node.option, shouldExpand, [...node.path]);
    }
    if (shouldExpand && !node.children) {
        void loadNodeChildren(node).then((children) => {
            if (children?.length === 0) {
                expandedNodeIds.delete(node.id);
            }
        });
    }
}

function selectNode(node: Branch) {
    if (node.option.disabled || !isPanelOpen.value) {
        return;
    }
    activeNodeId.value = node.id;
    if (isLinkedSelection.value && !node.children) {
        setNodeExpanded(node, true);
    } else if (props.multiple) {
        const next = selectionState.value.toggle(node);
        if (next !== selectedKeys.value) {
            commit(next);
        } else {
            setNodeExpanded(node, true);
        }
    } else {
        commit(node.option.value);
        closePanel(true);
    }
}

function handleKeydown(event: KeyboardEvent) {
    const key = getNavigationKey(event);
    const node = visibleNodes.value.find((row) => row.id === activeNodeId.value);
    if (!key || !node) {
        return;
    }
    if (key === 'ArrowRight') {
        if (expandedNodeIds.has(node.id) && node.children) {
            activeNodeId.value = moveBranch(node.children, undefined, 'Home')?.id ?? node.id;
        } else {
            setNodeExpanded(node, true);
        }
    } else if (key === 'ArrowLeft') {
        if (expandedNodeIds.has(node.id)) {
            setNodeExpanded(node, false);
        } else if (node.path.length > 1) {
            activeNodeId.value = pathId(node.path.slice(0, -1));
        }
    } else if (key === 'Enter' || key === ' ') {
        if (failedLoads.has(node.id) && key === 'Enter') {
            setNodeExpanded(node, true);
        } else {
            selectNode(node);
        }
    } else {
        activeNodeId.value = moveBranch(visibleNodes.value, activeNodeId.value, key)?.id;
    }
}

function clearSelection() {
    if (selectedKeys.value.length && commit(props.multiple ? [] : null)) {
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
            :aria-controls="isPanelOpen ? treeId : undefined"
            :aria-activedescendant="isPanelOpen && activeNodeId ? getNodeId(activeNodeId) : undefined"
            @click="togglePanel"
            @keydown="handleKeydown"
            @focus="emit('focus', $event)"
            @blur="emit('blur', $event)"
        >
            <span :class="{ placeholder: !selectedKeys.length }" :title="selectedLabel">{{
                selectedKeys.length ? selectedLabel : (placeholder ?? t('ui.select.placeholder'))
            }}</span>
            <sys-ui-icon :name="isPanelOpen ? 'down' : 'right'" size="sm" />
        </button>
        <button
            v-if="clearable && selectedKeys.length && !disabled && !readonly"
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
            :id="treeId"
            ref="panelRef"
            class="sys-ui-panel"
            role="tree"
            :aria-label="t('ui.select.tree')"
            :aria-multiselectable="multiple"
            @mousedown.prevent
        >
            <div v-if="!visibleNodes.length" class="empty" role="status">
                <slot name="empty">{{ t('ui.select.empty') }}</slot>
            </div>
            <div
                v-for="node in visibleNodes"
                :id="getNodeId(node.id)"
                :key="node.id"
                class="branch"
                role="treeitem"
                :style="{ paddingInlineStart: `${(node.path.length - 1) * 18 + 4}px` }"
                :aria-level="node.path.length"
                :aria-posinset="node.position"
                :aria-setsize="node.size"
                :aria-disabled="!!node.option.disabled"
                :aria-expanded="node.children?.length === 0 ? undefined : expandedNodeIds.has(node.id)"
                :aria-checked="multiple ? selectionState.states.get(node.id) : undefined"
                :aria-selected="multiple ? undefined : selectionState.states.get(node.id) === true"
                :aria-busy="pendingLoads.has(node.id)"
                :data-active="node.id === activeNodeId"
                @click="selectNode(node)"
            >
                <span
                    v-if="node.children?.length !== 0"
                    class="disclosure"
                    aria-hidden="true"
                    @click.stop="setNodeExpanded(node, !expandedNodeIds.has(node.id))"
                >
                    <sys-ui-icon :name="expandedNodeIds.has(node.id) ? 'down' : 'right'" size="sm" />
                </span>
                <span v-else class="disclosure" aria-hidden="true" />
                <span v-if="multiple" class="mark" aria-hidden="true">
                    <sys-ui-icon v-if="selectionState.states.get(node.id) === true" name="check" size="xs" />
                </span>
                <span class="label">
                    <slot
                        name="node"
                        :option="node.option"
                        :node="node.option"
                        :path="[...node.path]"
                        :expanded="expandedNodeIds.has(node.id)"
                        :selected="selectionState.states.get(node.id) === true"
                        :indeterminate="selectionState.states.get(node.id) === 'mixed'"
                        :loading="pendingLoads.has(node.id)"
                        :label="getOptionLabel(node.option)"
                        >{{ getOptionLabel(node.option) }}</slot
                    >
                </span>
                <span v-if="pendingLoads.has(node.id)" class="hint" role="status">{{ t('ui.loading') }}</span>
                <span
                    v-else-if="failedLoads.has(node.id)"
                    class="retry"
                    role="alert"
                    @click.stop="setNodeExpanded(node, true)"
                    >{{ t('ui.select.retry') }}</span
                >
                <span v-else-if="!node.children" class="hint">{{ t('ui.select.unloaded') }}</span>
                <sys-ui-icon v-if="!multiple && selectionState.states.get(node.id)" name="check" size="sm" />
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use './hierarchy';

.disclosure {
    flex: none;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
}
</style>
