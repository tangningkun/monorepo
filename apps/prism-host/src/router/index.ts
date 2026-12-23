import { watch } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import MicroContainer from '@/components/micro-container.vue';
import { denied, modules, routeSources } from '@/modules';
import { canonicalModulePath } from '@/modules/registry';
import { session } from '@/session';
import { returnPath } from './auth';
import { homePage } from './home';
import { createRouteRegistry } from './registration';

const login = Symbol('login');
const usersPageKey = 'prism-system:users';
export const router = createRouter({
    history: createWebHistory(),
    sensitive: true,
    routes: [
        {
            path: '/login',
            name: login,
            components: { login: () => import('@/pages/login/index.vue') },
        },
        { path: homePage.path, name: homePage.key, component: () => import('@/pages/home/index.vue') },
        { path: '/:pathMatch(.*)*', component: MicroContainer },
    ],
});

router.beforeEach(async (to) => {
    await session.restore();
    if (to.name === login) {
        return session.snapshot.value ? returnPath(to.query.redirect, routeSources) : true;
    }
    if (!session.snapshot.value) {
        const query = to.fullPath === homePage.path ? {} : { redirect: to.fullPath };
        return { name: login, query, replace: true };
    }
    if (denied(to.path)) {
        return true;
    }
    const module = modules.value.find((item) => item.name === to.meta.moduleName);
    let path = canonicalModulePath(to.path, routeSources);
    if (module && path === to.path && (to.path === module.basePath || module.hasCatalog)) {
        path = module.pages.find((page) => page.key === to.name)?.path ?? module.path;
    }
    if (path && path !== to.path) {
        return { path, query: to.query, hash: to.hash, replace: true };
    }
});

/** 订阅授权目录并同步内置和远端页面，返回宿主卸载时的注销函数。 */
export function registerRoutes() {
    const registry = createRouteRegistry(router, MicroContainer, {
        [usersPageKey]: () => import('@/pages/users/index.vue'),
    });
    const unsubscribe = watch(modules, (visible) => void registry.sync(visible, !!session.snapshot.value), {
        flush: 'sync',
        immediate: true,
    });
    return () => {
        unsubscribe();
        registry.dispose();
    };
}
