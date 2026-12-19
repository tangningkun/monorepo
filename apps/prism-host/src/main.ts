import { createApp } from 'vue';
import { installPermissions } from '@prism/auth';
import { isRequestFailure } from '@prism/request';
import { installStores } from '@prism/stores';
import { initTheme, installI18n } from '@prism/ui';
import { messages } from './messages';
import '@/style.scss';
import App from '@/app.vue';
import { discovery } from '@/modules';
import { registerRoutes, router } from '@/router';
import { expired, initSession, session } from '@/session';
import { useMicroAppStore } from '@/stores/micro-app';
import { useNotificationStore } from '@/stores/notifications';
import { startMicroApps } from '@/utils/qiankun';

async function bootstrap() {
    initTheme();
    const app = createApp(App);
    const stores = installStores(app);
    const microApps = useMicroAppStore(stores.pinia);
    const { notify } = useNotificationStore(stores.pinia);
    const { current, subscribe } = installI18n(app, messages);
    const locale = { current, subscribe };
    const labels = () => messages[locale.current() === 'en' ? 'en' : 'zh-CN'].login;
    document.getElementById('app')!.textContent = labels().restoring;
    const disposeSession = await initSession(
        {
            onEnd(reason) {
                expired.value = reason === 'expired';
                const route = router.currentRoute.value;
                const query = expired.value && route.path !== '/login' ? { redirect: route.fullPath } : {};
                void router.replace({ path: '/login', query });
            },
            onForbidden: () => notify(labels().forbidden),
        },
        stores.resetAccount,
    );
    installPermissions(app, session.source);
    app.use(router);
    await router.isReady();
    app.mount('#app');
    const unregisterRoutes = registerRoutes();
    const stopMicroApps = startMicroApps(router, locale, microApps, notify);
    void discovery.start();
    function refreshSession() {
        if (document.visibilityState === 'visible') {
            void session.refresh().catch((error: unknown) => {
                if (!isRequestFailure(error) || !['aborted', 'forbidden', 'unauthorized'].includes(error.kind)) {
                    notify(labels().refreshFailed);
                }
            });
        }
    }
    document.addEventListener('visibilitychange', refreshSession);
    app.onUnmount(() => {
        document.removeEventListener('visibilitychange', refreshSession);
        disposeSession();
        discovery.stop();
        stopMicroApps();
        unregisterRoutes();
    });
    import.meta.hot?.dispose(() => app.unmount());
}

void bootstrap();
