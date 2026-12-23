import { taskPriorities, type Task } from '@prism/domain';
import { isCalendarDay, localDay, moveDay } from '@prism/utils';

const key = 'mortal:mock:tasks';
/** 首次访问时以本地今天为基准构造可跨月显示的演示任务。 */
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

/** 仅损坏或缺失的快照恢复初始样本，浏览器拒绝读取或清理时由会话提示重试。 */
export function loadTasks(): Task[] {
    const stored = sessionStorage.getItem(key);
    if (stored !== null) {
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

/** 整体保存任务快照供下次挂载读取，存储失败由会话调用方处理。 */
export function saveTasks(tasks: Task[]) {
    sessionStorage.setItem(key, JSON.stringify(tasks));
}

/** 退出或切换账号时丢弃本标签页的演示任务。 */
export function clearTasks() {
    sessionStorage.removeItem(key);
}
