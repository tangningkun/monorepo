import { onDeactivated, onScopeDispose, ref, watch, watchPostEffect, type Ref } from 'vue';

/** 将返回的布尔值绑定到 Ant 弹层的 open；缓存停用或卸载时关闭并中止本次交互，不触发业务确认。 */
export function useOverlayOpen(cancel?: () => void) {
    const open = ref(false);
    /** 仅清理仍打开的弹层，避免停用后卸载时重复取消。 */
    function close() {
        if (open.value) {
            open.value = false;
            cancel?.();
        }
    }
    onDeactivated(close);
    onScopeDispose(close);
    return open;
}

/** 传入触发区域的模板引用，返回值绑定 Ant Tooltip 的 v-model:open；悬停时按 Esc 也不移动焦点。 */
export function useTooltipOpen(trigger: Readonly<Ref<HTMLElement | null | undefined>>) {
    const open = useOverlayOpen();
    watchPostEffect((onCleanup) => {
        const element = trigger.value;
        if (!open.value || !element) {
            return;
        }
        // 悬停时焦点可能仍在标题上，在 Ant 对话框的内容区处理冒泡，早于外层关闭逻辑。
        const content = element.closest<HTMLElement>('[role="dialog"] [role="document"]');
        const scope = content ?? element.ownerDocument.documentElement;
        /** 只消费当前弹窗或触发区域内的 Esc，内联提示不拦截其他控件。 */
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229 || event.defaultPrevented) {
                return;
            }
            if (content || event.composedPath().includes(element) || event.target === element.ownerDocument.body) {
                event.stopPropagation();
            }
            open.value = false;
        };
        scope.addEventListener('keydown', handleEscape);
        onCleanup(() => scope.removeEventListener('keydown', handleEscape));
    });
    return open;
}

/**
 * 为需要指定首焦点的 Ant 弹层记录触发器，不注册键盘事件。
 * focusInitial 通过模板引用聚焦并返回是否成功。Modal 在 afterClose 调用回焦并关闭默认回焦；Drawer 在 afterOpenChange(false) 调用。
 * 没有内置 dialog 角色的弹层可传入 focusScope，以便关闭时识别仍位于本层的焦点。
 */
export function useDialogFocus(isOpen: () => boolean, focusInitial: () => boolean, focusScope?: () => Element | null) {
    let trigger: HTMLElement | undefined;
    let dialog: Element | null = null;
    watch(
        isOpen,
        (open) => {
            if (open) {
                dialog = null;
                trigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
            }
        },
        { flush: 'sync' },
    );
    // Teleport 内部的模板引用可能在弹窗打开后才挂载；每次打开只成功聚焦一次。
    watchPostEffect(() => {
        if (isOpen() && !dialog && focusInitial()) {
            dialog = focusScope?.() ?? document.activeElement?.closest('[role="dialog"]') ?? null;
        }
    });
    /** 停用、卸载或层级变化时不把焦点移出当前页面。 */
    function forget() {
        trigger = undefined;
        dialog = null;
    }
    onDeactivated(forget);
    onScopeDispose(forget);
    /** 仅在关闭动画完成且触发器仍挂载时恢复，不覆盖用户已移走的焦点。 */
    return function restoreFocus() {
        if (isOpen()) {
            return;
        }
        const active = document.activeElement;
        if (trigger?.isConnected && (active === document.body || dialog?.contains(active))) {
            trigger.focus({ preventScroll: true });
        }
        forget();
    };
}
