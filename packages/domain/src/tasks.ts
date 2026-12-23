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

/** 列表、看板与日程使用同一阶段，完成标记优先于进行中。 */
export function taskStage(task: Task): TaskStage {
    return task.done ? 'done' : task.inProgress ? 'doing' : 'todo';
}

/** 将页面阶段映射到任务的两个互斥标记，用于新增、编辑和批量迁移。 */
export function stageFields(stage: TaskStage) {
    return { done: stage === 'done', inProgress: stage === 'doing' };
}

/** 返回切换阶段后的任务副本，保留名称、日期和其他字段。 */
export function withStage(task: Task, stage: TaskStage): Task {
    return { ...task, ...stageFields(stage) };
}

/** 以本地 YYYY-MM-DD 比较截止日，已完成及未排期的任务不计入到期提醒。 */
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

/** 为当日列表创建比较器，先比较到期状态，再按优先级和截止日排序，无日期排在同组最后。 */
export function byUrgency(today: string) {
    /** 逾期优先于今日和其他待办，已完成任务置后。 */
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
