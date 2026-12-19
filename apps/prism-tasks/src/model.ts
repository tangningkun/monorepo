import { byUrgency, dueStatus, taskStage, type Task, type TaskPriority, type TaskStage } from '@prism/mock';

export interface TaskFilter {
    search: string;
    stage: TaskStage | 'all';
    priority: TaskPriority | 'all';
    due: 'all' | 'overdue' | 'today' | 'upcoming' | 'undated';
}

export function filterTasks(tasks: Task[], filter: TaskFilter, today: string) {
    const keyword = filter.search.trim().toLowerCase();
    return tasks
        .filter((task) => {
            if (filter.stage !== 'all' && taskStage(task) !== filter.stage) {
                return false;
            }
            if (filter.priority !== 'all' && task.priority !== filter.priority) {
                return false;
            }
            if (
                filter.due === 'undated' ? task.dueDate : filter.due !== 'all' && dueStatus(task, today) !== filter.due
            ) {
                return false;
            }
            return (
                !keyword || task.title.toLowerCase().includes(keyword) || task.titleEn?.toLowerCase().includes(keyword)
            );
        })
        .sort(byUrgency(today));
}

export function visibleSelection(visible: Task[], selected: number[]) {
    const ids = new Set(selected);
    return visible.filter((task) => ids.has(task.id)).map((task) => task.id);
}

export function editTitle(task: Task, original: string, input: string) {
    const title = input.trim();
    return title === original ? { title: task.title, titleEn: task.titleEn } : { title, titleEn: undefined };
}
