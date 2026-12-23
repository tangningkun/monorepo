import { watch } from 'vue';
import { taskActions, usePermission } from '@prism/auth';
import { useTaskSession } from '@prism/domain/vue';
import { createTaskCommands } from '../features/tasks/commands';

/** 绑定本次挂载的任务和实时权限；账号或操作权限变化时同步清除调用方的选中项、编辑或拖动状态。 */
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
    const { tasks, today, completed, failure, retryLoad, clearSaveFailure } = session;
    return {
        tasks,
        today,
        completed,
        failure,
        retryLoad,
        clearSaveFailure,
        ...createTaskCommands(session, hasPermission),
    };
}
