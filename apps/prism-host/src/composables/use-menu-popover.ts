import { ref, shallowRef } from 'vue';

/** 让弹层和触发器处于同一焦点区域，避免点击菜单内部时误判为离开。 */
function getMenuContainer(trigger: HTMLElement) {
    return trigger.parentElement ?? document.body;
}

/** 在宿主工具栏的每个 Ant Popover 中独立管理开关、键盘退出与焦点恢复。 */
export function useMenuPopover() {
    const isMenuOpen = ref(false);
    const menuTriggerRef = shallowRef<{ $el: HTMLElement }>();

    /** 主动关闭时将焦点交还触发按钮，不滚动页面。 */
    function closeMenu() {
        isMenuOpen.value = false;
        menuTriggerRef.value?.$el.focus({ preventScroll: true });
    }

    /** 焦点移到菜单外时只收起弹层，不抢回用户刚移走的焦点。 */
    function handleMenuBlur(event: FocusEvent) {
        if (
            event.relatedTarget instanceof Node &&
            !(event.currentTarget as HTMLElement).contains(event.relatedTarget)
        ) {
            isMenuOpen.value = false;
        }
    }

    /** 仅在当前菜单打开时消费 Escape，让外层对话框继续处理其他按键。 */
    function handleMenuEscape(event: KeyboardEvent) {
        if (isMenuOpen.value) {
            event.stopPropagation();
            closeMenu();
        }
    }

    /** 先恢复触发器焦点，再执行命令，让后续打开的对话框接管焦点。 */
    function handleMenuAction(action: () => void) {
        closeMenu();
        action();
    }

    return {
        isMenuOpen,
        menuTriggerRef,
        getMenuContainer,
        closeMenu,
        handleMenuBlur,
        handleMenuEscape,
        handleMenuAction,
    };
}
