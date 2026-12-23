import { onActivated, onDeactivated, ref, watchPostEffect, type Ref } from 'vue';

/** 只追踪活动详情页的一级场景与 API。按实际滚动留白判断当前段，切页后解除监听和布局观察。 */
export function useOutline(content: Ref<HTMLElement | undefined>) {
    const active = ref(true);
    const current = ref('');
    onActivated(() => {
        active.value = true;
    });
    onDeactivated(() => {
        active.value = false;
    });
    watchPostEffect((cleanup) => {
        const root = content.value;
        if (!active.value || !root) {
            return;
        }
        const targets = Array.from(root.querySelectorAll<HTMLElement>(':scope > section[id]'));
        if (!targets.length) {
            return;
        }
        let frame = 0;
        /** 按帧合并滚动、字号变化、异步示例及源码展开引起的重排。 */
        function schedule() {
            if (frame) {
                return;
            }
            frame = requestAnimationFrame(() => {
                frame = 0;
                const offset = parseFloat(getComputedStyle(targets[0]).scrollMarginBlockStart) + 1;
                const last = targets[targets.length - 1];
                const atEnd = window.scrollY > 0 && last.getBoundingClientRect().bottom <= window.innerHeight + 1;
                current.value = atEnd
                    ? last.id
                    : (targets.findLast((target) => target.getBoundingClientRect().top <= offset) ?? targets[0]).id;
            });
        }
        const observer = new ResizeObserver(schedule);
        targets.forEach((target) => observer.observe(target));
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        schedule();
        cleanup(() => {
            observer.disconnect();
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            cancelAnimationFrame(frame);
        });
    });
    /** 不写入历史，聚焦并滚动到当前详情内的目标；尊重减少动画偏好。 */
    function jumpToSection(id: string) {
        const target = content.value?.querySelector<HTMLElement>(`#${id}`);
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({
            block: 'start',
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
    }
    return { current, jumpToSection };
}
