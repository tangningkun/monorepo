import assert from 'node:assert/strict';
import test from 'node:test';
import { byUrgency, dueStatus, taskStage, withStage, type Task } from '@prism/domain';

const overdue: Task = { id: 1, title: '评审', done: false, inProgress: true, dueDate: '2026-02-28', priority: 'low' };
const today = '2026-03-01';

test('看板完成、重新打开任务时，日程提醒同步消失和恢复，不改动原快照', () => {
    const completed = withStage(overdue, 'done');
    assert.equal(taskStage(overdue), 'doing');
    assert.equal(completed.inProgress, false);
    assert.equal(dueStatus(completed, today), undefined);
    const reopened = withStage(completed, 'todo');
    assert.equal(taskStage(reopened), 'todo');
    assert.equal(dueStatus(reopened, today), 'overdue');
});

test('紧急度优先于优先级，同级未来任务按截止日排列，未排期和已完成排后', () => {
    const high: Task = { ...overdue, id: 2, priority: 'high', dueDate: today };
    const undated = { ...high, id: 3, dueDate: undefined };
    const later = { ...high, id: 4, dueDate: '2026-04-01' };
    const earlier = { ...high, id: 5, dueDate: '2026-03-02' };
    const done = withStage({ ...overdue, id: 6 }, 'done');
    const items = [done, undated, later, earlier, high, overdue];
    assert.deepEqual(
        items.sort(byUrgency(today)).map((item) => item.id),
        [1, 2, 5, 4, 3, 6],
    );
});
