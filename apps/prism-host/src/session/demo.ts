import type { SessionApi, SessionView } from '@prism/api';
import { taskActions } from '@prism/auth';
import { mockDelay } from '@prism/mock';

export const demoAccount = { username: 'admin', password: '123456' };
const identities: SessionView[] = [
    {
        user: { id: demoAccount.username, displayName: '林知夏' },
        roles: ['admin'],
        permissions: [
            'prism-workbench:home',
            'prism-workbench:schedule',
            'prism-workbench:hello',
            'prism-workbench:about',
            'prism-analytics:overview',
            'prism-analytics:reports',
            'prism-library:demo',
            'prism-tasks:list',
            'prism-tasks:board',
            ...Object.values(taskActions),
        ],
    },
    { user: { id: 'reader', displayName: '周远' }, roles: ['reader'], permissions: ['prism-tasks:list'] },
    { user: { id: 'guest', displayName: '顾清' }, roles: ['guest'], permissions: [] },
];
const key = 'prism:demo-user';

/** 创建按浏览器标签页隔离的演示会话接口，latency 指定模拟登录延迟的毫秒数。 */
export function createDemoApi(latency = 280): SessionApi {
    return {
        /** 等待可取消的模拟延迟后校验凭据，成功时仅保存用户 ID 并返回演示身份。 */
        async signIn({ username, password }, signal) {
            await mockDelay(latency, signal);
            const view = identities.find(({ user }) => user.id === username.trim());
            if (!view || password !== demoAccount.password) {
                throw { kind: 'unauthorized', status: 401, message: 'Invalid credentials' };
            }
            sessionStorage.setItem(key, view.user.id);
            return view;
        },
        /** 用当前标签页保存的 ID 查找演示身份，未登录或账号不存在时返回 null。 */
        async current(signal) {
            signal.throwIfAborted();
            const id = sessionStorage.getItem(key);
            return identities.find(({ user }) => user.id === id) ?? null;
        },
        /** 清除当前标签页的演示用户 ID，已取消的请求不改动存储。 */
        async signOut(signal) {
            signal.throwIfAborted();
            sessionStorage.removeItem(key);
        },
    };
}
