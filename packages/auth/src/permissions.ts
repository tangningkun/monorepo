import { computed, inject, shallowRef, type App, type InjectionKey, type Ref } from 'vue';
import type { SessionView } from '@prism/api';

export const taskActions = {
    create: 'tasks.create',
    edit: 'tasks.edit',
    remove: 'tasks.delete',
    move: 'tasks.move',
} as const;

export interface PermissionSource {
    current(): SessionView | null;
    subscribe(listener: (value: SessionView | null) => void): () => void;
}

/** 只复制桥接契约中的字段，不把传输对象、令牌或可变数组发布给订阅者。 */
export function freezeSession({ user, roles, permissions }: SessionView): SessionView {
    return Object.freeze({
        user: Object.freeze({ id: user.id, displayName: user.displayName }),
        roles: Object.freeze([...roles]),
        permissions: Object.freeze([...permissions]),
    });
}

/** 基于最新快照按编码精确匹配权限和角色，无会话时两种检查均返回 false。 */
export function createPermissions(snapshot: Readonly<Ref<SessionView | null>>) {
    return {
        snapshot,
        hasPermission: (code: string) => snapshot.value?.permissions.includes(code) ?? false,
        hasRole: (role: string) => snapshot.value?.roles.includes(role) ?? false,
    };
}

const key: InjectionKey<ReturnType<typeof createPermissions>> = Symbol('permissions');
const anonymous = createPermissions(computed(() => null));

/** 读取当前应用注入的权限查询接口，未安装时按匿名用户处理。 */
export function usePermission() {
    return inject(key, anonymous);
}

/** 有会话源时注入权限并同步快照，返回取消订阅函数；应用卸载时也会自动退订。 */
export function installPermissions(app: App, source?: PermissionSource) {
    if (!source) {
        return;
    }
    const value = shallowRef(source.current());
    app.provide(key, createPermissions(computed(() => value.value)));
    const unsubscribe = source.subscribe((next) => (value.value = next));
    app.onUnmount(unsubscribe);
    return unsubscribe;
}
