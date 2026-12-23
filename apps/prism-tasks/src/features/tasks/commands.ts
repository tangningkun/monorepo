import { taskActions } from '@prism/auth';
import { stageFields, taskStage, type Task, type TaskStage } from '@prism/domain';
import type { TaskSession } from '@prism/domain/vue';

export type TaskDetails = Omit<Task, 'id' | 'done' | 'inProgress'>;

/** 为当前会话构建写命令；每次提交重新检查授权，返回 false 表示未写入。 */
export function createTaskCommands(
    session: Pick<TaskSession, 'tasks' | 'add' | 'update' | 'move' | 'remove'>,
    hasPermission: (code: string) => boolean,
) {
    /** 读取调用时的操作权限，不缓存账号快照。 */
    function can(action: keyof typeof taskActions) {
        return hasPermission(taskActions[action]);
    }
    /** 非默认阶段新增时同时要求创建权限和迁移权限。 */
    function add(details: TaskDetails, stage: TaskStage = 'todo') {
        if (!can('create') || (stage !== 'todo' && !can('move'))) {
            return false;
        }
        return session.add({ ...details, ...stageFields(stage) }) !== undefined;
    }
    /** 按提交时的原阶段判断是否需要迁移权限，任务已不存在则拒绝。 */
    function update(id: number, details: TaskDetails, stage: TaskStage) {
        if (!can('edit')) {
            return false;
        }
        // 编辑期间任务可能已被移动，以提交时的状态为准。
        const current = session.tasks.value.find((task) => task.id === id);
        if (!current || (taskStage(current) !== stage && !can('move'))) {
            return false;
        }
        return session.update(id, { ...details, ...stageFields(stage) });
    }
    /** 已授权且有选中项时才向会话提交阶段变更。 */
    function move(ids: readonly number[], stage: TaskStage) {
        if (!can('move') || !ids.length) {
            return false;
        }
        return session.move(ids, stage);
    }
    /** 已授权且有明确目标时才向会话提交删除。 */
    function remove(ids: readonly number[]) {
        if (!can('remove') || !ids.length) {
            return false;
        }
        return session.remove(ids);
    }
    return { can, add, update, move, remove };
}
