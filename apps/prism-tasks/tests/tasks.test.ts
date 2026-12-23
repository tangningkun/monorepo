import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { shallowRef } from 'vue';
import { createPermissions, taskActions, type SessionView } from '@prism/auth';
import { taskStage, type Task } from '@prism/domain';
import { loadTasks } from '@prism/mock';
import { createTaskSession } from '@prism/mock/task-session';
import { editTitle, filterTasks, visibleSelection, type TaskFilter } from '../src/features/tasks/model';
import { createTaskCommands } from '../src/features/tasks/commands';

const today = '2026-05-10';
const tasks: Task[] = [
    { id: 10, title: '评审', titleEn: 'Review', done: true, priority: 'high', dueDate: '2026-05-08' },
    { id: 22, title: '排期', titleEn: 'Plan', done: false, priority: 'normal', dueDate: '2026-05-08' },
    {
        id: 31,
        title: '评审计划',
        titleEn: 'Review plan',
        done: false,
        priority: 'high',
        dueDate: today,
        inProgress: true,
    },
    { id: 47, title: '无日期', done: false, priority: 'low' },
];
const all: TaskFilter = { search: '', stage: 'all', priority: 'all', due: 'all' };

test('优先显示逾期和今日任务；中英文搜索、状态、优先级和日期条件取交集', () => {
    /** 仅覆盖本轮筛选项，按页面展示次序返回任务 ID。 */
    const ids = (filter: Partial<TaskFilter>) =>
        filterTasks(tasks, { ...all, ...filter }, today).map((task) => task.id);
    assert.deepEqual(ids({}), [22, 31, 47, 10]);
    assert.deepEqual(ids({ search: '  PLAN ', stage: 'doing', priority: 'high', due: 'today' }), [31]);
    assert.deepEqual(ids({ search: '评审', due: 'overdue' }), []);
    assert.deepEqual(ids({ due: 'undated' }), [47]);
    assert.deepEqual(ids({ due: 'overdue' }), [22]);
});

test('只改日期时保留双语标题，主动改名后两种语言都显示新标题', () => {
    assert.deepEqual(editTitle(tasks[0], 'Review', 'Review'), { title: '评审', titleEn: 'Review' });
    assert.deepEqual(editTitle(tasks[0], 'Review', ' New title '), { title: 'New title', titleEn: undefined });
});

/** 从固定快照创建会话，同一用例重挂载时可读取已保存的变更。 */
function taskSession(t: TestContext) {
    let value: string | null = JSON.stringify(tasks);
    const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    Object.defineProperty(globalThis, 'sessionStorage', {
        configurable: true,
        value: {
            getItem: () => value,
            setItem: (_key: string, next: string) => {
                value = next;
            },
            removeItem: () => {
                value = null;
            },
        },
    });
    t.after(() => {
        if (original) {
            Object.defineProperty(globalThis, 'sessionStorage', original);
        } else {
            Reflect.deleteProperty(globalThis, 'sessionStorage');
        }
    });
    return createTaskSession();
}

test('看板迁移与批处理按可见 ID 更新同一会话，重新挂载仍保留结果', (t) => {
    const session = taskSession(t);
    session.move([10], 'doing');
    assert.equal(taskStage(loadTasks()[0]), 'doing');
    const visible = filterTasks(session.tasks.value, { ...all, priority: 'high' }, today);
    const selected = visibleSelection(visible, [31, 47, 10]);
    session.move(selected, 'done');
    assert.deepEqual(loadTasks().map(taskStage), ['done', 'todo', 'done', 'todo']);
    session.remove(selected);
    session.update(47, { dueDate: today });
    const id = session.add({ title: '新增', priority: 'low', done: false });
    const next = createTaskSession();
    assert.deepEqual(
        next.tasks.value.map((task) => task.id),
        [id, 22, 47],
    );
    assert.equal(next.tasks.value.at(-1)?.dueDate, today);
});

const details = { title: '调整排期', priority: 'low' } as const;

test('读取受阻时禁止写入，重新读取成功后沿用原有记录及编号', (t) => {
    const original = taskSession(t).tasks.value;
    const reads = t.mock.method(sessionStorage, 'getItem', () => {
        throw new DOMException('Storage blocked', 'SecurityError');
    });
    const writes = t.mock.method(sessionStorage, 'setItem');
    const session = createTaskSession();
    const commands = createTaskCommands(session, () => true);
    session.clearSaveFailure();
    assert.equal(session.failure.value, 'load');
    assert.deepEqual(session.tasks.value, []);
    assert.equal(commands.add(details), false);
    assert.equal(commands.remove([22]), false);
    assert.equal(writes.mock.callCount(), 0);
    reads.mock.restore();
    session.retryLoad();
    assert.equal(session.failure.value, undefined);
    assert.deepEqual(session.tasks.value, original);
    assert.equal(session.add({ ...details, done: false }), 48);
    assert.equal(writes.mock.callCount(), 1);
});

test('损坏的任务快照清理受阻时禁止覆盖，重试成功后恢复初始样本', (t) => {
    taskSession(t);
    sessionStorage.setItem('mortal:mock:tasks', '{');
    const removal = t.mock.method(sessionStorage, 'removeItem', () => {
        throw new DOMException('Storage blocked', 'SecurityError');
    });
    const session = createTaskSession();
    assert.equal(session.failure.value, 'load');
    assert.equal(session.add({ ...details, done: false }), undefined);
    assert.equal(sessionStorage.getItem('mortal:mock:tasks'), '{');
    removal.mock.restore();
    session.retryLoad();
    assert.equal(session.failure.value, undefined);
    assert.ok(session.tasks.value.length);
    assert.equal(sessionStorage.getItem('mortal:mock:tasks'), null);
});

test('写入失败时新增、编辑、迁移和删除都保留快照，重试只保存一次', (t) => {
    const session = taskSession(t);
    const before = session.tasks.value;
    const commands = createTaskCommands(session, () => true);
    const writes = t.mock.method(sessionStorage, 'setItem', () => {
        throw new DOMException('Storage full', 'QuotaExceededError');
    });
    assert.equal(commands.add(details), false);
    assert.equal(commands.update(22, details, 'todo'), false);
    assert.equal(commands.move([22, 31], 'done'), false);
    assert.equal(commands.remove([10]), false);
    assert.equal(session.failure.value, 'save');
    assert.equal(session.tasks.value, before);
    assert.deepEqual(loadTasks(), before);
    writes.mock.restore();
    assert.equal(commands.add(details), true);
    assert.equal(session.failure.value, undefined);
    const [added, ...remaining] = loadTasks();
    assert.equal(added.id, 48);
    assert.equal(added.title, details.title);
    assert.deepEqual(remaining, before);
});

test('只有列表读取权限时，单项和批量命令都不能写入会话或缓存', (t) => {
    const session = taskSession(t);
    const before = session.tasks.value;
    const commands = createTaskCommands(session, (code) => code === 'prism-tasks:list');
    commands.add(details);
    commands.update(22, details, 'todo');
    commands.move([10], 'todo');
    commands.move([22, 31], 'done');
    commands.remove([47]);
    commands.remove([10, 22]);
    assert.equal(session.tasks.value, before);
    assert.deepEqual(loadTasks(), before);
});

test('撤权前取得的保存、拖放和删除命令按调用时权限执行', (t) => {
    const session = taskSession(t);
    const snapshot = shallowRef<SessionView | null>({
        user: { id: 'test', displayName: '测试用户' },
        roles: [],
        permissions: Object.values(taskActions),
    });
    const { add, update, move, remove } = createTaskCommands(session, createPermissions(snapshot).hasPermission);
    add(details, 'doing');
    update(22, details, 'done');
    move([10, 31], 'todo');
    remove([47]);
    const before = session.tasks.value;
    const stored = loadTasks();
    assert.deepEqual(stored.map(taskStage), ['doing', 'todo', 'done', 'todo']);
    snapshot.value = null;
    add(details);
    update(22, { ...details, title: '越权编辑' }, 'done');
    move([10], 'doing');
    remove([22, 31]);
    assert.equal(session.tasks.value, before);
    assert.deepEqual(loadTasks(), stored);
});

test('新增、编辑权限不包含迁移权限：只能用默认状态新增或保留当前状态', (t) => {
    const session = taskSession(t);
    const before = session.tasks.value;
    const commands = createTaskCommands(session, (code) => code === taskActions.create || code === taskActions.edit);
    commands.add(details, 'done');
    commands.update(31, details, 'todo');
    commands.move([31], 'done');
    assert.equal(session.tasks.value, before);
    commands.add(details);
    commands.update(31, details, 'doing');
    const saved = loadTasks();
    assert.equal(saved.find((task) => task.id === 31)?.title, details.title);
    assert.deepEqual(saved.map(taskStage), ['todo', 'done', 'todo', 'doing', 'todo']);
});
