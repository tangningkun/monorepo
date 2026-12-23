import { ref } from 'vue';
import { mockDelay } from '@prism/mock';

/** 下一次开始的模拟请求消费失败开关，晚到的请求不会消费用户刚设的新开关。 */
export function useSampleRequest() {
    const failNext = ref(false);

    /** 只在本地等待，并在仍有效的请求上交付预设失败。 */
    async function wait(signal: AbortSignal, delay = 240) {
        signal.throwIfAborted();
        const fail = failNext.value;
        failNext.value = false;
        await mockDelay(delay, signal);
        signal.throwIfAborted();
        if (fail) {
            throw new Error('Simulated request failure');
        }
    }

    return { failNext, wait };
}
