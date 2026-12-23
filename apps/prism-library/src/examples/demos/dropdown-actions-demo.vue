<script setup lang="ts">
import { computed, onDeactivated, ref, shallowRef, useId, watchEffect } from 'vue';
import { Button as AButton, Dropdown as ADropdown, Menu as AMenu, Tag as ATag, type MenuProps } from 'ant-design-vue';
import { PrismIcon, useI18n } from '@prism/ui';

const { locale } = useI18n();
/** 按当前语言返回任务状态和操作名称。 */
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const menuId = useId();
const triggerRef = shallowRef<{ focus: () => void }>();
const menuRef = shallowRef<{ $el: HTMLElement }>();
const isOpen = ref(false);
const isDone = ref(false);
const isArchived = ref(false);
const isPinned = ref(false);
const actions = computed(() => [
    {
        key: 'done',
        label: isDone.value ? label('重新打开', 'Reopen') : label('标记完成', 'Mark complete'),
        disabled: isArchived.value,
    },
    {
        key: 'archive',
        label: isArchived.value ? label('移出归档', 'Unarchive') : label('归档任务', 'Archive task'),
        disabled: !isDone.value,
    },
    { key: 'pin', label: isPinned.value ? label('取消置顶', 'Unpin') : label('置顶任务', 'Pin task') },
]);

/** 仅定位本菜单内可用的 Ant 菜单项，跳过当前不可执行的命令。 */
function getEnabledItems(menu: HTMLElement) {
    return Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'));
}

// 弹层挂载时仍可能隐藏，等首次可见再聚焦；提前关闭、停用或卸载都会取消观察。
watchEffect((onCleanup) => {
    const menu = menuRef.value?.$el;
    if (!isOpen.value || !menu) {
        return;
    }
    const observer = new ResizeObserver(([entry]) => {
        if (!entry.contentRect.width || !isOpen.value || !menu.isConnected) {
            return;
        }
        observer.disconnect();
        getEnabledItems(menu)[0]?.focus({ preventScroll: true });
    });
    observer.observe(menu);
    onCleanup(() => observer.disconnect());
});

/** 确认命令或按 Esc 时将焦点还给当前行的触发按钮。 */
function closeMenu() {
    isOpen.value = false;
    triggerRef.value?.focus();
}

/** 只在命令可用时修改本行，归档状态下须先移出归档再重开任务。 */
const handleAction: MenuProps['onClick'] = ({ key, domEvent }) => {
    // Ant 在 keydown 时执行命令，阻止同一次 Enter 再次点击刚恢复焦点的按钮。
    domEvent.preventDefault();
    if (key === 'done' && !isArchived.value) {
        isDone.value = !isDone.value;
    }
    if (key === 'archive' && isDone.value) {
        isArchived.value = !isArchived.value;
    }
    if (key === 'pin') {
        isPinned.value = !isPinned.value;
    }
    closeMenu();
};

/** 方向键在可用项间循环；空格触发当前项，Enter 保留 Ant 原生行为。 */
function handleMenuKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && isOpen.value) {
        event.stopPropagation();
        closeMenu();
        return;
    }
    const item = event.target as HTMLElement;
    if (event.key === ' ' && item.getAttribute('role') === 'menuitem') {
        event.preventDefault();
        item.click();
        return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return;
    }
    event.preventDefault();
    if (!isOpen.value) {
        isOpen.value = true;
        return;
    }
    if (!menuRef.value) {
        return;
    }
    const items = getEnabledItems(menuRef.value.$el);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    items[(items.indexOf(item) + step + items.length) % items.length]?.focus();
}

/** 焦点离开整组时关闭，不将焦点从新目标抢回。 */
function handleMenuBlur(event: FocusEvent) {
    if (event.relatedTarget instanceof Node && !(event.currentTarget as HTMLElement).contains(event.relatedTarget)) {
        isOpen.value = false;
    }
}
onDeactivated(() => {
    isOpen.value = false;
});
</script>

<template>
    <div class="flex w-full flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
            <span class="text-(--m-secondary)">T-204</span>
            <strong>{{ label('核对月报', 'Check monthly report') }}</strong>
            <a-tag v-if="isPinned" color="blue">{{ label('已置顶', 'Pinned') }}</a-tag>
            <a-tag v-if="isArchived">{{ label('已归档', 'Archived') }}</a-tag>
            <a-tag v-else :color="isDone ? 'success' : 'processing'">{{
                isDone ? label('已完成', 'Completed') : label('待处理', 'Open')
            }}</a-tag>
        </div>
        <div class="relative ms-auto" @keydown="handleMenuKeydown" @focusout="handleMenuBlur">
            <a-dropdown
                v-model:open="isOpen"
                trigger="click"
                placement="bottomRight"
                destroy-popup-on-hide
                :get-popup-container="(trigger) => trigger.parentElement ?? trigger"
            >
                <a-button
                    ref="triggerRef"
                    class="inline-flex! items-center justify-center"
                    :aria-label="label('任务操作', 'Task actions')"
                    aria-haspopup="menu"
                    :aria-expanded="isOpen"
                    :aria-controls="isOpen ? menuId : undefined"
                >
                    <template #icon><prism-icon name="more" /></template>
                </a-button>
                <template #overlay>
                    <a-menu
                        :id="menuId"
                        ref="menuRef"
                        :items="actions"
                        :aria-label="label('任务操作', 'Task actions')"
                        @mousedown.prevent
                        @click="handleAction"
                    />
                </template>
            </a-dropdown>
        </div>
    </div>
</template>
