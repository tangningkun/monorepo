import { computed, inject, onUnmounted, provide, ref, shallowRef, type InjectionKey } from 'vue';
import { localDay } from '@prism/ui/core/calendar';
import { loadTasks, saveTasks, withStage, type Task, type TaskStage } from './tasks';

const sessionKey: InjectionKey<ReturnType<typeof createTaskSession>> = Symbol('task-session');

export function createTaskSession() {
    const tasks = shallowRef(loadTasks());
    const today = ref(localDay(new Date()));
    const completed = computed(() => tasks.value.filter((task) => task.done).length);
    let nextId = tasks.value.reduce((max, task) => Math.max(max, task.id), 0) + 1;

    function commit(next: Task[]) {
        saveTasks(next);
        tasks.value = next;
    }
    function add(draft: Omit<Task, 'id'>) {
        if (!Number.isSafeInteger(nextId)) {
            nextId = 1;
        }
        while (tasks.value.some((task) => task.id === nextId)) {
            nextId++;
        }
        const id = nextId++;
        commit([{ ...draft, id }, ...tasks.value]);
        return id;
    }
    function update(id: number, changes: Partial<Omit<Task, 'id'>>) {
        commit(tasks.value.map((task) => (task.id === id ? { ...task, ...changes } : task)));
    }
    function move(ids: readonly number[], stage: TaskStage) {
        const targets = new Set(ids);
        commit(tasks.value.map((task) => (targets.has(task.id) ? withStage(task, stage) : task)));
    }
    function remove(ids: readonly number[]) {
        const targets = new Set(ids);
        commit(tasks.value.filter((task) => !targets.has(task.id)));
    }
    return { tasks, today, completed, add, update, move, remove };
}

// 每次挂载只读一次缓存，路由缓存页共用同一份数据；跨应用只交换序列化任务。
export function provideTaskSession() {
    const session = createTaskSession();
    provide(sessionKey, session);
    let timer: ReturnType<typeof setTimeout>;
    function refreshDay() {
        const now = new Date();
        session.today.value = localDay(now);
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        timer = setTimeout(refreshDay, tomorrow.getTime() - now.getTime());
    }
    refreshDay();
    onUnmounted(() => clearTimeout(timer));
}

export function useTaskSession() {
    const session = inject(sessionKey);
    if (!session) {
        throw new Error('请在应用根组件调用 provideTaskSession');
    }
    return session;
}
