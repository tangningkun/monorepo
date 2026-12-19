import { nextTick, onDeactivated, readonly, ref, shallowRef, watch } from 'vue';

export function useFloatingPanel(
    disabled: () => boolean,
    onChange?: (visible: boolean) => void,
    align: 'start' | 'end' = 'start',
) {
    const open = ref(false);
    const anchor = shallowRef<HTMLElement>();
    const panel = shallowRef<HTMLElement>();

    function show() {
        if (!open.value && !disabled()) {
            open.value = true;
            onChange?.(true);
        }
    }
    function close(restoreFocus = false) {
        if (open.value) {
            open.value = false;
            onChange?.(false);
            if (restoreFocus) {
                nextTick(() =>
                    anchor.value?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true }),
                );
            }
        }
    }
    function toggle() {
        if (open.value) {
            close();
        } else {
            show();
        }
    }

    watch(disabled, (locked) => {
        if (locked) {
            close();
        }
    });
    onDeactivated(() => close());
    watch(
        [open, panel],
        ([visible, popup], _, cleanup) => {
            const trigger = anchor.value;
            if (!visible || !popup || !trigger) {
                return;
            }
            const doc = trigger.ownerDocument;
            // 原生顶层避开祖先的 overflow 裁剪，同时保留微应用内的 DOM 和主题继承。
            if (popup.showPopover && popup.isConnected) {
                popup.popover = 'manual';
                popup.showPopover();
            }
            function position() {
                if (!trigger || !popup) {
                    return;
                }
                const rect = trigger.getBoundingClientRect();
                const { clientWidth: width, clientHeight: height } = doc.documentElement;
                if (
                    !trigger.getClientRects().length ||
                    rect.bottom <= 0 ||
                    rect.top >= height ||
                    rect.right <= 0 ||
                    rect.left >= width
                ) {
                    close();
                    return;
                }
                const below = height - rect.bottom - 14;
                const above = rect.top - 14;
                const upwards = below < Math.min(420, popup.scrollHeight + 2) && above > below;
                const maxWidth = Math.max(0, width - 16);
                popup.style.maxWidth = `${maxWidth}px`;
                popup.style.minWidth = `${Math.min(maxWidth, rect.width)}px`;
                popup.style.maxHeight = `${Math.max(0, Math.min(420, upwards ? above : below))}px`;
                const left = align === 'end' ? rect.right - popup.offsetWidth : rect.left;
                popup.style.left = `${Math.max(8, Math.min(left, width - 8 - popup.offsetWidth))}px`;
                popup.style.top = `${Math.max(8, upwards ? rect.top - popup.offsetHeight - 6 : rect.bottom + 6)}px`;
            }
            function outside(event: Event) {
                const target = event.target as Node;
                if (!trigger?.contains(target) && !popup?.contains(target)) {
                    close();
                }
            }
            function escape(event: KeyboardEvent) {
                if (event.key === 'Escape' && !event.isComposing && !event.defaultPrevented && open.value) {
                    event.preventDefault();
                    event.stopPropagation();
                    close(true);
                }
            }
            position();
            const observer = new ResizeObserver(position);
            observer.observe(trigger);
            observer.observe(popup);
            doc.addEventListener('pointerdown', outside, true);
            doc.addEventListener('focusin', outside, true);
            doc.addEventListener('scroll', position, true);
            window.addEventListener('resize', position);
            trigger.addEventListener('keydown', escape);
            if (!trigger.contains(popup)) {
                popup.addEventListener('keydown', escape);
            }
            cleanup(() => {
                observer.disconnect();
                doc.removeEventListener('pointerdown', outside, true);
                doc.removeEventListener('focusin', outside, true);
                doc.removeEventListener('scroll', position, true);
                window.removeEventListener('resize', position);
                trigger.removeEventListener('keydown', escape);
                popup.removeEventListener('keydown', escape);
                if (popup.isConnected && popup.hidePopover && popup.popover) {
                    popup.hidePopover();
                }
            });
        },
        { flush: 'post' },
    );
    return { open: readonly(open), panel, anchor, show, close, toggle };
}
