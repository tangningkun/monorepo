import { ref, shallowRef } from 'vue';
import { DISCOVERY_TIMEOUT_MS, probeRegistration, type ProbeReport } from './probe';
import type { ShellModule, Source } from './registry';

const DISCOVERY_INTERVAL_MS = 5000;

/** 每轮只发布一次完整快照，慢响应或单个入口故障不会改变其他应用的相对顺序。 */
export function createDiscovery(sources: readonly Source[], request = fetch, timeoutMs = DISCOVERY_TIMEOUT_MS) {
    const modules = shallowRef<ShellModule[]>([]);
    const reports = shallowRef<ReadonlyMap<string, ProbeReport>>(new Map());
    const isDiscovered = ref(false);
    const isDiscovering = ref(false);
    let timer: ReturnType<typeof setInterval> | undefined;
    let controller: AbortController | undefined;
    let pending: Promise<void> | undefined;

    /** 并行探测各入口，超时后取消本轮请求；并发调用共享同一轮探测结果。 */
    function refresh() {
        if (pending) {
            return pending;
        }
        const round = new AbortController();
        controller = round;
        isDiscovering.value = true;
        const deadline = setTimeout(() => round.abort(), timeoutMs);
        // 请求适配器或响应体可能忽略取消；仅让未完成的来源在截止时返回离线。
        const cancelled = new Promise<undefined>((resolve) => {
            round.signal.addEventListener('abort', () => resolve(undefined), { once: true });
        });
        pending = Promise.all(
            sources.map((source) => Promise.race([probeRegistration(source, round.signal, request), cancelled])),
        )
            .then((results) => {
                if (controller !== round) {
                    return;
                }
                const snapshot = new Map<string, ProbeReport>();
                const online: ShellModule[] = [];
                results.forEach((result, index) => {
                    const { name } = sources[index];
                    snapshot.set(name, result?.report ?? { state: 'timeout', elapsedMs: timeoutMs });
                    if (result?.module) {
                        const previous = modules.value.find((item) => item.name === name);
                        online.push(
                            previous && JSON.stringify(previous) === JSON.stringify(result.module)
                                ? previous
                                : result.module,
                        );
                    }
                });
                reports.value = snapshot;
                if (
                    online.length !== modules.value.length ||
                    online.some((item, index) => item !== modules.value[index])
                ) {
                    modules.value = online;
                }
                isDiscovered.value = true;
            })
            .finally(() => {
                clearTimeout(deadline);
                if (controller === round) {
                    controller = undefined;
                    pending = undefined;
                    isDiscovering.value = false;
                }
            });
        return pending;
    }

    /** 立即发起或复用一轮探测并返回其 Promise，有入口时只启动一个轮询定时器。 */
    function start() {
        if (!timer && sources.length) {
            timer = setInterval(refresh, DISCOVERY_INTERVAL_MS);
        }
        return refresh();
    }

    /** 停止轮询并中止当前探测，保留上次已发布的在线模块列表。 */
    function stop() {
        clearInterval(timer);
        timer = undefined;
        // 先撤销本轮发布权，避免停止后晚到的响应覆盖新一轮结果。
        const active = controller;
        controller = undefined;
        pending = undefined;
        isDiscovering.value = false;
        active?.abort();
    }

    return { modules, reports, isDiscovered, isDiscovering, start, stop, refresh };
}
