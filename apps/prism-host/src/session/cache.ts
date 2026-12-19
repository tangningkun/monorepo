import { clearNotifications, clearTasks } from '@prism/mock';
import { screenLockKey } from '../components/screenLock';
import { favoritePagesKey, recentPagesKey } from '../router/home';
import { tabsKey } from '../router/tabs';

const ownerKey = 'prism:workspace-owner';

/** 缓存归属只用于隔离标签页数据，不能作为登录依据。 */
export function syncAccountCache(id?: string, resetAccount?: () => void) {
    sessionStorage.removeItem('mortal:mock:signed-in');
    if (id && sessionStorage.getItem(ownerKey) === id) {
        return;
    }
    sessionStorage.removeItem(ownerKey);
    sessionStorage.removeItem(screenLockKey);
    sessionStorage.removeItem(tabsKey);
    sessionStorage.removeItem(recentPagesKey);
    sessionStorage.removeItem(favoritePagesKey);
    clearNotifications();
    clearTasks();
    if (id) {
        sessionStorage.setItem(ownerKey, id);
    }
    resetAccount?.();
}
