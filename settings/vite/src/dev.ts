import { once } from 'node:events';
import { existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { loadAppEnv } from './env';

/** 并行启动前检查应用端口是否重复或被占用，探测后立即释放端口。 */
async function checkDevPorts() {
    const ports = new Map<number, string>();
    for (const app of readdirSync('apps', { withFileTypes: true })) {
        const root = resolve('apps', app.name);
        if (!app.isDirectory() || !app.name.startsWith('prism-') || !existsSync(join(root, 'package.json'))) {
            continue;
        }
        const { port } = loadAppEnv('development', root);
        if (ports.has(port)) {
            throw new Error(`${ports.get(port)} 和 ${app.name} 的 VITE_PORT 重复：${port}`);
        }
        ports.set(port, app.name);
    }

    for (const [port, name] of ports) {
        const server = createServer();
        try {
            server.listen(port);
            await once(server, 'listening');
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
                throw new Error(`${name} 的端口 ${port} 已被占用，请先停止占用该端口的服务。`);
            }
            throw error;
        } finally {
            if (server.listening) {
                server.close();
            }
        }
    }
}

checkDevPorts().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
