import { ConfigProvider } from 'ant-design-vue';
import { createApp, h } from 'vue';
import { installPermissions } from '@prism/auth';
import { loadNotifications, saveNotifications } from '@prism/mock';
import { isRequestFailure } from '@prism/request';
import { installStores } from '@prism/stores';
import { initTheme, installI18n, useAntConfig } from '@prism/ui';
import { messages } from './locales';
import '@/styles/index.scss';
import App from '@/app.vue';
import { discovery } from '@/modules';
import { registerRoutes, router } from '@/router';
import { expired, initSession, session } from '@/session';
import { useMicroAppStore } from '@/stores/micro-app';
import { notificationSourceKey, useNotificationStore } from '@/stores/notifications';
import { startMicroApps } from '@/runtime/qiankun';

/** 先恢复会话和路由，再挂载带统一 Ant 配置的宿主并启动微应用发现。 */
async function bootstrap() {
    initTheme();
    const app = createApp({
        /** 在应用上下文就绪后读取语言和主题，切换偏好时仅更新 Ant 配置。 */
        setup() {
            const config = useAntConfig();
            return () => h(ConfigProvider, config.value, () => h(App));
        },
    });
    app.provide(notificationSourceKey, { load: loadNotifications, save: saveNotifications });
    const stores = installStores(app);
    const microApps = useMicroAppStore(stores.pinia);
    const { notify } = useNotificationStore(stores.pinia);
    const { current, subscribe } = installI18n(app, messages);
    const locale = { current, subscribe };
    /** 按当前语言读取启动提示，刷新失败时也使用最新偏好。 */
    const labels = () => messages[locale.current() === 'en' ? 'en' : 'zh-CN'].login;
    document.getElementById('app')!.textContent = labels().restoring;
    const disposeSession = await initSession(
        {
            /** 会话过期时保留原地址供重新登录跳转，主动退出则不保留。 */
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
    /** 标签重新可见时复核会话；忽略取消和已由会话层处理的错误。 */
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
