import { computed, onScopeDispose, ref, shallowReactive, shallowRef, useId, watch } from 'vue';
import { branches, type Branch } from '../core/hierarchy';
import type { LoadChildren, Option, OptionKey } from '../core/types';
import { useFloatingPanel } from './panel';

interface HierarchyProps {
    options: readonly Option[];
    loadChildren?: LoadChildren;
    disabled?: boolean;
    readonly?: boolean;
}

type LoadError = (error: unknown, option: Option, path: OptionKey[]) => void;

export function useBranches(props: HierarchyProps, onError: LoadError, onReset?: () => void) {
    const loaded = shallowReactive(new Map<string, readonly Option[]>());
    const pending = shallowReactive(new Map<string, { path: OptionKey[]; controller: AbortController }>());
    const failed = shallowReactive(new Set<string>());
    const roots = computed(() => branches(props.options, !!props.loadChildren, loaded));

    function cancel(prefix: readonly OptionKey[] = []) {
        for (const [id, request] of pending) {
            if (prefix.every((key, index) => key === request.path[index])) {
                pending.delete(id);
                request.controller.abort();
            }
        }
    }
    watch(
        [() => props.options, () => props.loadChildren],
        () => {
            cancel();
            loaded.clear();
            failed.clear();
            onReset?.();
        },
        { deep: true, flush: 'sync' },
    );
    onScopeDispose(cancel);

    async function load({ option, id, path, children }: Branch) {
        if (
            !props.loadChildren ||
            children ||
            loaded.has(id) ||
            pending.has(id) ||
            option.disabled ||
            props.disabled ||
            props.readonly
        ) {
            return;
        }
        const controller = new AbortController();
        pending.set(id, { path, controller });
        failed.delete(id);
        try {
            const result = await props.loadChildren(option, controller.signal);
            if (!controller.signal.aborted) {
                loaded.set(id, result);
                return result;
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                failed.add(id);
                onError(error, option, [...path]);
            }
        } finally {
            // 旧请求即使忽略了 signal，也不能移除同一路径的新请求。
            if (!controller.signal.aborted) {
                pending.delete(id);
            }
        }
    }
    return { roots, pending, failed, load, cancel };
}

export function useHierarchy(props: HierarchyProps, onOpen: (visible: boolean) => void, onError: LoadError) {
    const data = useBranches(props, onError, () => floating.close());
    const locked = () => !!(props.disabled || props.readonly);
    const floating = useFloatingPanel(locked, (visible) => {
        if (!visible) {
            data.cancel();
        }
        onOpen(visible);
    });
    const trigger = shallowRef<HTMLButtonElement>();
    const active = ref<string>();
    const id = useId();
    const itemId = (key: string) => `${id}-${encodeURIComponent(key)}`;
    const focus = () => trigger.value?.focus();

    watch(
        [active, floating.open],
        () => {
            if (floating.open.value) {
                floating.panel.value
                    ?.querySelector('[data-active="true"]')
                    ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }
        },
        { flush: 'post' },
    );

    function navigationKey(event: KeyboardEvent) {
        if (event.isComposing || event.defaultPrevented || locked()) {
            return;
        }
        const key = event.key;
        if (key === 'Tab') {
            floating.close();
            return;
        }
        if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' '].includes(key)) {
            return;
        }
        event.preventDefault();
        if (!floating.open.value) {
            floating.show();
            return;
        }
        return key;
    }
    return { ...floating, ...data, active, id, itemId, trigger, focus, navigationKey };
}
