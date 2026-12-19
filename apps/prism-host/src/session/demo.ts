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

export function createDemoApi(latency = 280): SessionApi {
    return {
        async signIn({ username, password }, signal) {
            await mockDelay(latency, signal);
            const view = identities.find(({ user }) => user.id === username.trim());
            if (!view || password !== demoAccount.password) {
                throw { kind: 'unauthorized', status: 401, message: 'Invalid credentials' };
            }
            sessionStorage.setItem(key, view.user.id);
            return view;
        },
        async current(signal) {
            signal.throwIfAborted();
            const id = sessionStorage.getItem(key);
            return identities.find(({ user }) => user.id === id) ?? null;
        },
        async signOut(signal) {
            signal.throwIfAborted();
            sessionStorage.removeItem(key);
        },
    };
}
