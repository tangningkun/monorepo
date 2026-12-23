import { inject, type InjectionKey, type Ref } from 'vue';
import type { Task, TaskStage, TrafficCounts } from '../index';

export interface TaskSession {
    readonly tasks: Readonly<Ref<Task[]>>;
    readonly today: Readonly<Ref<string>>;
    readonly completed: Readonly<Ref<number>>;
    readonly failure: Readonly<Ref<'load' | 'save' | undefined>>;
    /** 只重试失败的初次读取，读到任务前禁止写入。 */
    retryLoad(): void;
    /** 关闭当前操作的保存提示，不影响读取失败状态。 */
    clearSaveFailure(): void;
    /** 保存后返回分配的任务编号，失败返回 undefined。 */
    add(draft: Omit<Task, 'id'>): number | undefined;
    /** 仅更新提交的字段，未传入的字段保持不变。 */
    update(id: number, changes: Partial<Omit<Task, 'id'>>): boolean;
    /** 将所选任务移到同一个阶段。 */
    move(ids: readonly number[], stage: TaskStage): boolean;
    /** 从当前会话移除确认过的任务。 */
    remove(ids: readonly number[]): boolean;
}

export const taskSessionKey: InjectionKey<TaskSession> = Symbol('task-session');
export const trafficKey: InjectionKey<readonly TrafficCounts[]> = Symbol('traffic');

/** 在当前应用的任务或日程组件中读取挂载级会话；未配置数据源时立即报错，不回退到样例。 */
export function useTaskSession() {
    const session = inject(taskSessionKey, null);
    if (!session) {
        throw new Error('请在应用根组件提供任务会话');
    }
    return session;
}

/** 在工作台组件或分析 Store 初始化时读取按日升序的指标样本，缺少来源时不伪造空报表。 */
export function useTraffic() {
    const traffic = inject(trafficKey, null);
    if (!traffic) {
        throw new Error('请在应用入口提供流量数据');
    }
    return traffic;
}
