import { ref, watch } from 'vue';
import { createSession, type Credentials, type Session } from '@prism/auth';
import { httpSession } from './configuration';
import { syncAccountCache } from './cache';

export let session: Session;
export let demoAccount: Credentials | undefined;
export const expired = ref(false);

export async function initSession(events: Parameters<typeof createSession>[1], resetAccount: () => void) {
    let api = httpSession(import.meta.env, location.origin);
    if (import.meta.env.DEV && import.meta.env.VITE_SESSION_MODE === 'mock') {
        const demo = await import('./demo');
        api = demo.createDemoApi();
        demoAccount = demo.demoAccount;
    }
    session = createSession(api, events);
    const stop = watch(
        session.phase,
        (phase) => {
            if (phase === 'authenticated' || phase === 'anonymous') {
                syncAccountCache(session.snapshot.value?.user.id, resetAccount);
            }
            if (phase === 'authenticated') {
                expired.value = false;
            }
        },
        { flush: 'sync' },
    );
    return () => {
        stop();
        session.dispose();
    };
}
