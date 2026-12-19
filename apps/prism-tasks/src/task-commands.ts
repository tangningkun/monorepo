import { watch } from 'vue';
import { taskActions, usePermission } from '@prism/auth';
import { taskStage, type Task, type TaskStage } from '@prism/mock';
import { useTaskSession } from '@prism/mock/task-session';

export type TaskDetails = Omit<Task, 'id' | 'done' | 'inProgress'>;

function stageFields(stage: TaskStage) {
    return { done: stage === 'done', inProgress: stage === 'doing' };
}

export function createTaskCommands(
    session: ReturnType<typeof useTaskSession>,
    hasPermission: (code: string) => boolean,
) {
    function can(action: keyof typeof taskActions) {
        return hasPermission(taskActions[action]);
    }
    function add(details: TaskDetails, stage: TaskStage = 'todo') {
        if (!can('create') || (stage !== 'todo' && !can('move'))) {
            return false;
        }
        session.add({ ...details, ...stageFields(stage) });
        return true;
    }
    function update(id: number, details: TaskDetails, stage: TaskStage) {
        if (!can('edit')) {
            return false;
        }
        // 编辑期间任务可能已被移动，以提交时的状态为准。
        const current = session.tasks.value.find((task) => task.id === id);
        if (!current || (taskStage(current) !== stage && !can('move'))) {
            return false;
        }
        session.update(id, { ...details, ...stageFields(stage) });
        return true;
    }
    function move(ids: readonly number[], stage: TaskStage) {
        if (!can('move') || !ids.length) {
            return false;
        }
        session.move(ids, stage);
        return true;
    }
    function remove(ids: readonly number[]) {
        if (!can('remove') || !ids.length) {
            return false;
        }
        session.remove(ids);
        return true;
    }
    return { can, add, update, move, remove };
}

export function useTaskCommands(resetInteraction?: () => void) {
    const session = useTaskSession();
    const { snapshot, hasPermission } = usePermission();
    if (resetInteraction) {
        watch(
            [() => snapshot.value?.user.id, ...Object.values(taskActions).map((code) => () => hasPermission(code))],
            resetInteraction,
            { flush: 'sync' },
        );
    }
    const { tasks, today, completed } = session;
    return { tasks, today, completed, ...createTaskCommands(session, hasPermission) };
}
