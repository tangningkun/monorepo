import { isCalendarDay, localDay, moveDay } from '@prism/ui/core/calendar';

export const taskPriorities = ['high', 'normal', 'low'] as const;
export const taskStages = ['todo', 'doing', 'done'] as const;
export type TaskPriority = (typeof taskPriorities)[number];
export type TaskStage = (typeof taskStages)[number];

export interface Task {
    id: number;
    title: string;
    titleEn?: string;
    done: boolean;
    inProgress?: boolean;
    priority: TaskPriority;
    dueDate?: string;
}

const key = 'mortal:mock:tasks';
function initialTasks(today: string): Task[] {
    return [
        {
            id: 1,
            title: '评审工作台新版设计稿',
            titleEn: 'Review the new workbench design',
            done: false,
            priority: 'high',
            dueDate: today,
            inProgress: true,
        },
        {
            id: 2,
            title: '整理本周运营数据',
            titleEn: 'Compile this week’s operations data',
            done: false,
            priority: 'normal',
            dueDate: moveDay(today, -1),
        },
        {
            id: 3,
            title: '确认微应用上线计划',
            titleEn: 'Confirm the micro app release plan',
            done: false,
            priority: 'high',
            dueDate: moveDay(today, 2),
        },
        {
            id: 4,
            title: '同步组件库更新说明',
            titleEn: 'Share the component library release notes',
            done: true,
            priority: 'normal',
            dueDate: today,
        },
        { id: 5, title: '完成主题切换联调', titleEn: 'Test theme switching across apps', done: true, priority: 'low' },
    ];
}

export function taskStage(task: Task): TaskStage {
    return task.done ? 'done' : task.inProgress ? 'doing' : 'todo';
}

export function withStage(task: Task, stage: TaskStage): Task {
    return { ...task, done: stage === 'done', inProgress: stage === 'doing' };
}

export function dueStatus(task: Task, today: string) {
    if (task.done || !task.dueDate) {
        return;
    }
    if (task.dueDate < today) {
        return 'overdue';
    }
    if (task.dueDate === today) {
        return 'today';
    }
    return 'upcoming';
}

export function byUrgency(today: string) {
    function rank(task: Task) {
        if (task.done) {
            return 3;
        }
        const status = dueStatus(task, today);
        return status === 'overdue' ? 0 : status === 'today' ? 1 : 2;
    }
    return (a: Task, b: Task) =>
        rank(a) - rank(b) ||
        taskPriorities.indexOf(a.priority) - taskPriorities.indexOf(b.priority) ||
        (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31');
}

// 嵌入的应用各自打包，在同一标签页通过 sessionStorage 共享模拟任务。
export function loadTasks(): Task[] {
    const stored = sessionStorage.getItem(key);
    if (stored) {
        try {
            const tasks = JSON.parse(stored);
            if (
                Array.isArray(tasks) &&
                tasks.every(
                    (task) =>
                        Number.isSafeInteger(task?.id) &&
                        typeof task.title === 'string' &&
                        (task.titleEn === undefined || typeof task.titleEn === 'string') &&
                        typeof task.done === 'boolean',
                ) &&
                new Set(tasks.map((task) => task.id)).size === tasks.length
            ) {
                // 旧缓存没有优先级和截止日。只修正异常扩展字段，不丢弃用户任务。
                return tasks.map((task) => ({
                    id: task.id,
                    title: task.title,
                    titleEn: task.titleEn,
                    done: task.done,
                    priority: taskPriorities.includes(task.priority) ? task.priority : 'normal',
                    dueDate: isCalendarDay(task.dueDate) ? task.dueDate : undefined,
                    inProgress: !task.done && task.inProgress === true,
                }));
            }
        } catch {
            // 缓存不是合法 JSON 时恢复示例数据。
        }
        clearTasks();
    }
    return initialTasks(localDay(new Date()));
}

export function saveTasks(tasks: Task[]) {
    sessionStorage.setItem(key, JSON.stringify(tasks));
}

export function clearTasks() {
    sessionStorage.removeItem(key);
}
