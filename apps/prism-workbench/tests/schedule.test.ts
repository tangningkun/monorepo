import assert from 'node:assert/strict';
import test from 'node:test';
import type { Task } from '@prism/domain';
import { buildSchedule } from '../src/pages/schedule/model';

test('日历保留已完成任务；待办分组按本地日历跨月计算未来七天，不含今天', () => {
    /** 生成仅截止日和完成状态不同的任务，隔离日期分组条件。 */
    const task = (id: number, dueDate?: string, done = false): Task => ({
        id,
        title: `任务 ${id}`,
        priority: 'normal',
        dueDate,
        done,
    });
    const tasks = [
        task(1, '2024-02-28'),
        task(2, '2024-02-28', true),
        task(3, '2024-02-29'),
        task(4, '2024-03-07'),
        task(5, '2024-03-01'),
        task(6, '2024-03-08'),
        task(7),
        task(8, undefined, true),
    ];
    const { days, periods } = buildSchedule(tasks, '2024-02-29');
    assert.deepEqual(days.get('2024-02-28'), tasks.slice(0, 2));
    assert.deepEqual(periods.overdue, [tasks[0]]);
    assert.deepEqual(periods.today, [tasks[2]]);
    assert.deepEqual(periods.upcoming, [tasks[4], tasks[3]]);
    assert.deepEqual(periods.undated, [tasks[6]]);
});
