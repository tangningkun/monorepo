import { ConfigProvider } from 'ant-design-vue';
import { createApp, h, inject, ref, type App, type Component, type InjectionKey } from 'vue';
import { qiankunWindow, renderWithQiankun } from 'vite-plugin-qiankun/dist/helper';
import { freezeSession, installPermissions, taskActions, type PermissionSource } from '@prism/auth';
import { installStores, type Pinia } from '@prism/stores';
import { initTheme, installI18n, useAntConfig, type AppMessages, type LocaleBridge } from '@prism/ui';

export interface ModuleInfo {
    name: string;
    title: string;
    titleEn?: string;
    description: string;
    descriptionEn?: string;
    icon: string;
    /** Host 内置模块没有独立的微应用入口。 */
    entry?: string;
    basePath: string;
    path: string;
}

export type { ApplicationRegistration, PageCatalog, PageGroup, PublicPage } from './registration';

/** 嵌入时只有宿主写浏览器历史。桥接值为带挂载前缀、查询串和锚点的站内地址。 */
export interface PageNavigation {
    version: 1;
    /** 未激活时返回 undefined，避免卸载中的应用发起导航。 */
    current(): string | undefined;
    navigate(fullPath: string, replace?: boolean): void;
    /** 仅接收已确认的同模块跳转；返回值必须在卸载时调用。 */
    subscribe(listener: (fullPath: string) => void): () => void;
}

export interface HostBridge {
    readonly modules: readonly ModuleInfo[];
    /** 各微应用独立打包 Vue，不能依赖跨实例的响应式追踪。 */
    onModulesChange?: (listener: (modules: readonly ModuleInfo[]) => void) => () => void;
    navigation?: PageNavigation;
    locale?: LocaleBridge;
    readonly session?: PermissionSource;
    runRequest?<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T>;
    /** 关闭标签或局部刷新时使指定页面失效。参数为不含查询串和锚点的绝对路径。 */
    onInvalidate?: (listener: (path: string) => void) => () => void;
    openModule: (name: string) => void;
    notify: (message: string) => void;
}

export interface MicroContext {
    basePath: string;
    host?: HostBridge;
}

const contextKey: InjectionKey<MicroContext> = Symbol('micro');

/** 获取本次挂载的路由基址和可选宿主桥，缺少 createMicroApp 注入的上下文时抛错。 */
export function useMicro() {
    const context = inject(contextKey);
    if (!context) {
        throw new Error('请使用 createMicroApp 启动子应用');
    }
    return context;
}

type Setup = (app: App, context: MicroContext, pinia: Pinia) => void | (() => void);

/**
 * 为独立站点或 Qiankun 创建独立的 Vue 实例，禁止在挂载之间复用页面状态。
 * @param root 子应用根视图。
 * @param setup 挂载前安装插件，第三个参数为本次挂载专用的 Pinia；可返回配对的清理函数。
 * @param messages 当前应用的业务词典，公共控件词典由框架自动安装。
 */
export function createMicroApp(root: Component, setup?: Setup, messages?: AppMessages) {
    let dispose: (() => void) | undefined;

    /** 先清空再调用本次挂载的清理函数，避免重复卸载时再次释放资源。 */
    function unmount() {
        const cleanup = dispose;
        dispose = undefined;
        cleanup?.();
    }

    /** 在指定容器内创建独立应用，绑定本次挂载的主题、权限和状态；启动失败时配对清理。 */
    function mount(container: ParentNode | undefined, context: MicroContext, instanceName?: string) {
        // 嵌入时只允许在 Qiankun 提供的容器内查找，不能回退到主应用的 #app。
        const target = container?.querySelector<HTMLElement>('#app');
        if (!target || !context.basePath) {
            throw new Error('子应用缺少挂载节点 #app 或路由基址 basePath');
        }
        unmount();
        // 无内部路由的单页应用仅重建根视图，保留 Qiankun 挂载点及本次插件实例。
        const revision = ref(0);
        const unsubscribe = context.host?.navigation ? undefined : context.host?.onInvalidate?.(() => revision.value++);
        const app = createApp({
            /** 嵌入模式跟随宿主主题，局部刷新只重建带版本键的业务根视图。 */
            setup() {
                const config = useAntConfig(!!context.host);
                return () => h(ConfigProvider, config.value, () => h(root, { key: revision.value }));
            },
        });
        const stores = installStores(app);
        // 各 Vue 实例的 useId() 独立计数，嵌入时需隔离同一文档内的表单和 ARIA 关联。
        if (instanceName) {
            app.config.idPrefix = `micro-${instanceName}`;
        }
        let isMounted = false;
        let disposeI18n: (() => void) | undefined;
        let unsubscribePermissions: (() => void) | undefined;
        let cleanup: (() => void) | void;
        dispose = () => {
            try {
                try {
                    unsubscribe?.();
                } finally {
                    if (isMounted) {
                        app.unmount();
                    } else {
                        // Vue 只对成功挂载的应用执行 onUnmount。
                        try {
                            unsubscribePermissions?.();
                        } finally {
                            disposeI18n?.();
                        }
                    }
                }
            } finally {
                try {
                    cleanup?.();
                } finally {
                    stores.dispose();
                }
            }
        };
        try {
            disposeI18n = installI18n(app, messages, context.host).dispose;
            let permissionSource = context.host?.session;
            if (
                import.meta.env.DEV &&
                import.meta.env.VITE_STANDALONE_USER === 'demo' &&
                !qiankunWindow.__POWERED_BY_QIANKUN__ &&
                !context.host
            ) {
                const demo = freezeSession({
                    user: { id: 'standalone', displayName: '林知夏' },
                    roles: ['demo'],
                    permissions: [
                        'prism-workbench:schedule',
                        'prism-tasks:list',
                        'prism-tasks:board',
                        ...Object.values(taskActions),
                    ],
                });
                permissionSource = { current: () => demo, subscribe: () => () => {} };
            }
            unsubscribePermissions = installPermissions(app, permissionSource);
            app.provide(contextKey, context);
            cleanup = setup?.(app, context, stores.pinia);
            app.mount(target);
            isMounted = true;
        } catch (error) {
            try {
                unmount();
            } catch (cleanupError) {
                throw new AggregateError([error, cleanupError], '子应用启动及清理失败');
            }
            throw error;
        }
    }

    if (!qiankunWindow.__POWERED_BY_QIANKUN__) {
        initTheme();
        mount(document, { basePath: new URL(import.meta.env.BASE_URL, location.href).pathname });
        return;
    }

    renderWithQiankun({
        /** Qiankun 引导阶段不创建实例，所有初始化均留到每次挂载时完成。 */
        bootstrap() {},
        /** 使用 Qiankun 提供的容器和宿主上下文挂载，以实例名隔离 Vue 生成的 ID。 */
        mount({ container, basePath, host, name }) {
            mount(container, { basePath, host }, name);
        },
        unmount,
        /** 忽略 Qiankun 的属性更新，挂载期间的页面变化由宿主桥通知。 */
        update() {},
    });
}
