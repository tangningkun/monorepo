import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

/** 创建不继承外部端口的临时工作区，测试结束后删除该目录。 */
function workspace(t: TestContext) {
    const cwd = mkdtempSync(join(tmpdir(), 'prism-dev-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const env = { ...process.env };
    delete env.VITE_PORT;
    const entry = fileURLToPath(new URL('../src/dev.ts', import.meta.url));
    return {
        /** 写入最小应用清单和开发端口，模拟工作区发现。 */
        addApp(name: string, port: number) {
            const root = join(cwd, 'apps', name);
            mkdirSync(root, { recursive: true });
            writeFileSync(join(root, 'package.json'), '{}');
            writeFileSync(join(root, '.env.development'), `VITE_PORT=${port}`);
        },
        /** 在临时目录执行真实启动检查，返回退出状态和诊断输出。 */
        check() {
            return spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), entry], {
                cwd,
                env,
                encoding: 'utf8',
                timeout: 10000,
            });
        },
    };
}

test('开发端口重复时提示两个应用和端口', (t) => {
    const project = workspace(t);
    project.addApp('prism-one', 4201);
    project.addApp('prism-two', 4201);
    const result = project.check();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /prism-one/);
    assert.match(result.stderr, /prism-two/);
    assert.match(result.stderr, /4201/);
});

test('端口被占用时中止检查，释放后可重新启动', async (t) => {
    const project = workspace(t);
    const server = createServer().listen(0);
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    project.addApp('prism-host', port);
    project.addApp('docs', port);
    const busy = project.check();
    server.close();
    await once(server, 'close');
    assert.equal(busy.status, 1);
    assert.match(busy.stderr, new RegExp(`prism-host.*${port}.*占用`));
    const free = project.check();
    assert.equal(free.status, 0, free.stderr);
});
