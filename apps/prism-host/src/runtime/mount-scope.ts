/** 每次挂载独享一个作用域；切换目标或挂载失败时立即释放，不依赖子应用卸载是否成功。 */
export function createMountScope() {
    const controller = new AbortController();
    const { signal } = controller;
    const aborted = { kind: 'aborted' } as const;

    /** 登记宿主侧订阅，子应用主动退订和作用域销毁只会执行一次清理。 */
    function subscribe(register: () => () => void) {
        if (signal.aborted) {
            return () => undefined;
        }
        const release = register();
        let released = false;
        /** 解除当前监听，避免旧实例的重复退订影响同名新实例。 */
        function stop() {
            if (!released) {
                released = true;
                signal.removeEventListener('abort', stop);
                release();
            }
        }
        if (signal.aborted) {
            stop();
        } else {
            signal.addEventListener('abort', stop, { once: true });
        }
        return stop;
    }

    /** 在会话层处理结果前丢弃旧实例的响应，避免迟到的失败干扰新页面。 */
    async function run<T>(operation: (signal: AbortSignal) => Promise<T>, sessionSignal: AbortSignal) {
        if (signal.aborted) {
            throw aborted;
        }
        try {
            const result = await operation(AbortSignal.any([signal, sessionSignal]));
            if (!signal.aborted) {
                return result;
            }
        } catch (error) {
            if (!signal.aborted) {
                throw error;
            }
        }
        throw aborted;
    }

    return { subscribe, run, dispose: () => controller.abort() };
}
