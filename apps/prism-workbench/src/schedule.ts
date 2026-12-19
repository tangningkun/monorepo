import { byUrgency, dueStatus, type Task } from '@prism/mock';
import { moveDay } from '@prism/ui/core/calendar';

export const periods = ['today', 'overdue', 'upcoming', 'undated'] as const;
export type Period = (typeof periods)[number];

export function buildSchedule(tasks: Task[], today: string) {
    const end = moveDay(today, 7);
    const days = new Map<string, Task[]>();
    const groups: Record<Period, Task[]> = { today: [], overdue: [], upcoming: [], undated: [] };
    for (const task of [...tasks].sort(byUrgency(today))) {
        if (!task.dueDate) {
            if (!task.done) {
                groups.undated.push(task);
            }
            continue;
        }
        const day = days.get(task.dueDate) ?? [];
        day.push(task);
        days.set(task.dueDate, day);
        const status = dueStatus(task, today);
        if (status && task.dueDate <= end) {
            groups[status].push(task);
        }
    }
    groups.upcoming.sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
    return { days, periods: groups };
}
