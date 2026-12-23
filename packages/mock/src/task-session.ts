import { computed, onUnmounted, provide, ref, shallowRef } from 'vue';
import { withStage, type Task, type TaskStage } from '@prism/domain';
import { taskSessionKey } from '@prism/domain/vue';
import { localDay } from '@prism/utils';
import { loadTasks, saveTasks } from './tasks';

export { useTaskSession } from '@prism/domain/vue';

/** 每次挂载从本地快照创建独立的任务会话，用本地日历日判断截止状态。 */
export function createTaskSession() {
    const tasks = shallowRef<Task[]>([]);
    const failure = ref<'load' | 'save' | undefined>('load');
    const today = ref(localDay(new Date()));
    const completed = computed(() => tasks.value.filter((task) => task.done).length);
    let nextId = 1;

    /** 失败时保留原始快照，直到读取成功才允许分配任务编号和写入。 */
    function retryLoad() {
        if (failure.value !== 'load') {
            return;
        }
        try {
            tasks.value = loadTasks();
            nextId = tasks.value.reduce((max, task) => Math.max(max, task.id), 0) + 1;
            failure.value = undefined;
        } catch {
            failure.value = 'load';
        }
    }
    retryLoad();

    /** 切换编辑上下文时仅清除保存提示，不能解锁尚未读到的快照。 */
    function clearSaveFailure() {
        if (failure.value === 'save') {
            failure.value = undefined;
        }
    }
    /** 快照写入成功后再通知本次会话的订阅者，失败时保留现有任务和草稿。 */
    function commit(next: Task[]) {
        if (failure.value === 'load') {
            return false;
        }
        try {
            saveTasks(next);
        } catch {
            failure.value = 'save';
            return false;
        }
        clearSaveFailure();
        tasks.value = next;
        return true;
    }
    /** 新增任务并返回本地唯一编号，超过安全整数时从可用编号重新分配。 */
    function add(draft: Omit<Task, 'id'>) {
        if (!Number.isSafeInteger(nextId)) {
            nextId = 1;
        }
        while (tasks.value.some((task) => task.id === nextId)) {
            nextId++;
        }
        const id = nextId;
        if (commit([{ ...draft, id }, ...tasks.value])) {
            nextId++;
            return id;
        }
    }
    /** 合并指定编号的变更，保留未提交的字段。 */
    function update(id: number, changes: Partial<Omit<Task, 'id'>>) {
        return commit(tasks.value.map((task) => (task.id === id ? { ...task, ...changes } : task)));
    }
    /** 按选中的编号批量迁移阶段，未选任务保留原引用。 */
    function move(ids: readonly number[], stage: TaskStage) {
        const targets = new Set(ids);
        return commit(tasks.value.map((task) => (targets.has(task.id) ? withStage(task, stage) : task)));
    }
    /** 仅移除本次确认的编号，保留其他任务的顺序。 */
    function remove(ids: readonly number[]) {
        const targets = new Set(ids);
        return commit(tasks.value.filter((task) => !targets.has(task.id)));
    }
    return { tasks, today, completed, failure, retryLoad, clearSaveFailure, add, update, move, remove };
}

/** 在根组件提供本次挂载的演示会话，跨页共享快照；卸载时清理午夜定时器。 */
export function provideTaskSession() {
    const session = createTaskSession();
    provide(taskSessionKey, session);
    let timer: ReturnType<typeof setTimeout>;
    /** 以本地下一次午夜重新排期，避免夏令时造成日期漂移。 */
    function refreshDay() {
        const now = new Date();
        session.today.value = localDay(now);
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        timer = setTimeout(refreshDay, tomorrow.getTime() - now.getTime());
    }
    refreshDay();
    onUnmounted(() => clearTimeout(timer));
}
