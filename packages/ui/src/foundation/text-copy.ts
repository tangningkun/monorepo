import { getCurrentInstance, onActivated, onDeactivated, onScopeDispose, readonly, ref } from 'vue';

export type TextCopyStatus = 'idle' | 'pending' | 'copied' | 'manual' | 'failed';

/** 每个复制入口独立维护反馈。来源变更时调用 reset，已交给浏览器的写入无法撤回。 */
export function useTextCopy() {
    const status = ref<TextCopyStatus>('idle');
    let version = 0;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    /** 作废在途取值和写入反馈，并取消成功提示的定时器。 */
    function reset() {
        version++;
        clearTimeout(timer);
        status.value = 'idle';
    }

    /** 取值失败时允许重试，剪贴板受限时将原文交给页面供用户手动复制。 */
    async function copy(source: string | (() => Promise<string>), onManual?: (text: string) => void) {
        if (!active) {
            return;
        }
        reset();
        const current = version;
        status.value = 'pending';
        let text: string;
        try {
            text = typeof source === 'string' ? source : await source();
        } catch {
            if (current === version) {
                status.value = 'failed';
            }
            return;
        }
        if (current !== version) {
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            if (current === version) {
                status.value = 'manual';
                onManual?.(text);
            }
            return;
        }
        if (current === version) {
            status.value = 'copied';
            timer = setTimeout(reset, 2000);
        }
    }

    /** 停用或卸载后禁止旧回调再次触发复制。 */
    function stop() {
        active = false;
        reset();
    }
    if (getCurrentInstance()) {
        onDeactivated(stop);
        onActivated(() => {
            active = true;
        });
    }
    onScopeDispose(stop);
    return { copy, reset, status: readonly(status) };
}
