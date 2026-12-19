import { ref, shallowRef } from 'vue';
import { parseRegistration, type ShellModule, type Source } from './registry';

const DISCOVERY_INTERVAL_MS = 5000;
const DISCOVERY_TIMEOUT_MS = 2500;

/** 每轮只发布一次完整快照，慢响应或单个入口故障不会改变其他应用的相对顺序。 */
export function createDiscovery(sources: readonly Source[], request = fetch, timeoutMs = DISCOVERY_TIMEOUT_MS) {
    const modules = shallowRef<ShellModule[]>([]);
    const isDiscovered = ref(false);
    const isDiscovering = ref(false);
    let timer: ReturnType<typeof setInterval> | undefined;
    let controller: AbortController | undefined;
    let pending: Promise<void> | undefined;

    async function probe(source: Source, signal: AbortSignal) {
        try {
            const response = await request(new URL('prism.manifest.json', source.entry), { signal, cache: 'no-store' });
            // 静态站点可能将缺失的清单回退为 200 HTML，不能据此判定服务在线。
            if (!response.ok || !/^application\/json\b/i.test(response.headers.get('content-type') ?? '')) {
                return;
            }
            const registration = parseRegistration(source, await response.json());
            const previous = modules.value.find((item) => item.name === source.name);
            return previous && JSON.stringify(previous) === JSON.stringify(registration) ? previous : registration;
        } catch {
            return undefined;
        }
    }

    function refresh() {
        if (pending) {
            return pending;
        }
        const round = new AbortController();
        controller = round;
        isDiscovering.value = true;
        const deadline = setTimeout(() => round.abort(), timeoutMs);
        pending = Promise.all(sources.map((source) => probe(source, round.signal)))
            .then((results) => {
                if (controller !== round) {
                    return;
                }
                const online = results.filter((item): item is ShellModule => !!item);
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

    function start() {
        if (!timer && sources.length) {
            timer = setInterval(refresh, DISCOVERY_INTERVAL_MS);
        }
        return refresh();
    }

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

    return { modules, isDiscovered, isDiscovering, start, stop, refresh };
}
