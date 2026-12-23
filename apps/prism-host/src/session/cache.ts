import { watch } from 'vue';
import type { Session } from '@prism/auth';
import { clearNotifications, clearTasks } from '@prism/mock';
import { screenLockKey } from './screen-lock';
import { favoritePagesKey, recentPagesKey } from '../router/home';
import { tabsKey } from '../router/tabs';

const OWNER_KEY = 'prism:workspace-owner';

/** 缓存归属只用于隔离标签页数据，不能作为登录依据。 */
export function syncAccountCache(id?: string, resetAccount?: () => void) {
    try {
        sessionStorage.removeItem('mortal:mock:signed-in');
        if (id && sessionStorage.getItem(OWNER_KEY) === id) {
            return;
        }
        sessionStorage.removeItem(OWNER_KEY);
        sessionStorage.removeItem(screenLockKey);
        sessionStorage.removeItem(tabsKey);
        sessionStorage.removeItem(recentPagesKey);
        sessionStorage.removeItem(favoritePagesKey);
        clearNotifications();
        clearTasks();
        if (id) {
            sessionStorage.setItem(OWNER_KEY, id);
        }
    } catch (error) {
        console.warn('Unable to update workspace cache ownership', error);
    }
    resetAccount?.();
}

/** 只在身份已确认或明确退出时切换缓存归属；返回停止监听的函数。 */
export function watchAccountCache({ phase, snapshot }: Session, resetAccount: () => void) {
    return watch(
        () =>
            phase.value === 'authenticated' ? snapshot.value?.user.id : phase.value === 'anonymous' ? null : undefined,
        (id) => {
            if (id !== undefined) {
                syncAccountCache(id ?? undefined, resetAccount);
            }
        },
        { immediate: true, flush: 'sync' },
    );
}
