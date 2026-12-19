import { resolve } from 'node:path';
import type { ConfigEnv, Plugin, UserConfig } from 'vite';
import { loadAppEnv } from './env';
import type { ApplicationRegistration } from '@prism/micro/registration';
import vue from '@vitejs/plugin-vue';
import qiankun from 'vite-plugin-qiankun';

const REGISTRATION_FILE = 'prism.manifest.json';

/** 开发和静态部署对外提供同一份注册信息，不需要执行远端应用脚本来读取菜单。 */
function registrationPlugin(app: ApplicationRegistration): Plugin {
    const source = JSON.stringify({ ...app, version: 1 });
    return {
        name: 'prism:registration',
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
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: REGISTRATION_FILE, source });
        },
    };
}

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
        css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
        server,
        preview: server,
        plugins: [vue(), app && registrationPlugin(app), app && qiankun(app.name, { useDevMode: command === 'serve' })],
    };
}
