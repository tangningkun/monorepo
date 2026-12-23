import { resolve } from 'node:path';
import type { ConfigEnv, Plugin, UserConfig } from 'vite';
import { loadAppEnv } from './env';
import type { ApplicationRegistration } from '@prism/micro/registration';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import qiankun from 'vite-plugin-qiankun';

export { loadAppEnv };

const REGISTRATION_FILE = 'prism.manifest.json';

/** 将各页共用的 Vue 运行时和离线图标分开缓存；Ant 控件和业务代码仍按实际引用关系拆分。 */
function manualChunks(id: string) {
    if (/\/node_modules\/(?:vue|@vue|pinia|vue-router|vue-i18n|@intlify)\//.test(id)) {
        return 'vendor-vue';
    }
    if (/\/node_modules\/(?:@lucide|@iconify|@iconify-icons)\//.test(id)) {
        return 'vendor-icons';
    }
}

/** 开发和静态部署对外提供同一份注册信息，不需要执行远端应用脚本来读取菜单。 */
function registrationPlugin(app: ApplicationRegistration): Plugin {
    const source = JSON.stringify({ ...app, version: 1 });
    return {
        name: 'prism:registration',
        /** 仅拦截注册清单请求，开发时返回与构建产物相同的 JSON。 */
        configureServer(server) {
            server.middlewares.use((request, response, next) => {
                if (request.url?.split('?')[0] !== `/${REGISTRATION_FILE}`) {
                    return next();
                }
                response.setHeader('Content-Type', 'application/json; charset=utf-8');
                response.setHeader('Access-Control-Allow-Origin', '*');
                response.setHeader('Cache-Control', 'no-store');
                response.end(source);
            });
        },
        /** 构建子应用时输出与开发服务相同的清单，供宿主独立发现。 */
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: REGISTRATION_FILE, source });
        },
    };
}

/** 为当前应用启用 Vue 和 Tailwind；仅传入子应用注册信息时生成清单并接入 Qiankun。 */
export function createViteConfig({ mode, command, isPreview }: ConfigEnv, app?: ApplicationRegistration): UserConfig {
    const root = process.cwd();
    const { env, port } = loadAppEnv(mode, root);

    let base = '/';
    if (app && (command === 'build' || isPreview)) {
        // 插件将入口改写为动态 import，需要从子应用而非主应用的源加载。
        const url = new URL(env.VITE_PUBLIC_BASE || `http://localhost:${port}/`);
        if (!['http:', 'https:'].includes(url.protocol) || url.search || url.hash || url.username || url.password) {
            throw new Error('VITE_PUBLIC_BASE 必须是 HTTP(S) 目录地址');
        }
        base = url.href.endsWith('/') ? url.href : `${url.href}/`;
    }

    const server = { host: true, port, strictPort: true, open: false };
    return {
        root,
        base,
        resolve: { alias: { '@': resolve(root, 'src') }, dedupe: ['vue'] },
        // 提前预构建共享语言菜单的新入口，避免开发时首次发现依赖触发整页刷新。
        optimizeDeps: { include: ['ant-design-vue/es/menu'] },
        css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
        server,
        preview: server,
        build: {
            rollupOptions: {
                output: { manualChunks, onlyExplicitManualChunks: true },
            },
        },
        plugins: [
            tailwindcss(),
            vue(),
            app && registrationPlugin(app),
            app && qiankun(app.name, { useDevMode: command === 'serve' }),
        ],
    };
}
