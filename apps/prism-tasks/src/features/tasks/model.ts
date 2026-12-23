import { createSearchMatcher } from '@prism/utils';
import { byUrgency, dueStatus, taskStage, type Task, type TaskPriority, type TaskStage } from '@prism/domain';

export interface TaskFilter {
    search: string;
    stage: TaskStage | 'all';
    priority: TaskPriority | 'all';
    due: 'all' | 'overdue' | 'today' | 'upcoming' | 'undated';
}

/** 对双语标题及业务条件执行联合筛选，返回按紧急程度排序的新数组。 */
export function filterTasks(tasks: Task[], filter: TaskFilter, today: string) {
    const matches = createSearchMatcher(filter.search);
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
            return matches(task.title) || matches(task.titleEn);
        })
        .sort(byUrgency(today));
}

/** 按当前显示顺序返回可见的已选编号，避免批量操作影响筛选外任务。 */
export function visibleSelection(visible: Task[], selected: number[]) {
    const ids = new Set(selected);
    return visible.filter((task) => ids.has(task.id)).map((task) => task.id);
}

/** 只修改其他字段时保留双语标题；用户改名后清除原译名。 */
export function editTitle(task: Task, original: string, input: string) {
    const title = input.trim();
    return title === original ? { title: task.title, titleEn: task.titleEn } : { title, titleEn: undefined };
}
