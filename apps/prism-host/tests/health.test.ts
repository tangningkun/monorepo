import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { checkDevServices } from '../src/modules/health';
import { resolveSources } from '../src/modules/registry';

test('健康检查读取宿主 HTML 和启用目录的真实清单，部分失败不影响其余入口', async (t) => {
    const visits: string[] = [];
    let valid = false;
    const server = createServer((request, response) => {
        const path = request.url!;
        visits.push(path);
        if (path === '/') {
            response.setHeader('Content-Type', 'text/html');
            response.end(valid ? '<div id="app"></div>' : '<html>Other</html>');
        } else if (path === '/bad/prism.manifest.json' && !valid) {
            response.writeHead(503).end('Private');
        } else {
            response.setHeader('Content-Type', 'application/json');
            response.end(JSON.stringify({ version: 1, name: path.split('/')[1], title: '应用', description: '' }));
        }
    }).listen(0);
    t.after(() => {
        server.close();
    });
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    const sources = resolveSources(
        ['desk', 'bad', 'disabled'].map((name) => ({
            name,
            entry: `http://localhost:${port}/${name}`,
            enabled: name !== 'disabled',
        })),
    );
    const initial = await checkDevServices(port, sources);
    assert.deepEqual(
        initial.map(({ ready }) => ready),
        [false, true, false],
    );
    assert.match(initial[0].message, /HTML/);
    assert.match(initial[2].message, /HTTP 503/);
    assert.doesNotMatch(initial[2].message, /Private/);
    assert.deepEqual(visits.sort(), ['/', '/bad/prism.manifest.json', '/desk/prism.manifest.json']);
    valid = true;
    assert.ok((await checkDevServices(port, sources)).every(({ ready }) => ready));
});

test('自动检查只重试冷启动中断的清单，不重复读取健康宿主', async (t) => {
    let hostVisits = 0;
    let attempts = 0;
    const server = createServer((request, response) => {
        if (request.url === '/') {
            hostVisits++;
            response.writeHead(200, { 'Content-Type': 'text/html' }).end('<div id="app"></div>');
        } else if (++attempts === 1) {
            response.destroy();
        } else {
            response
                .writeHead(200, { 'Content-Type': 'application/json' })
                .end(JSON.stringify({ version: 1, name: 'desk', title: '工作台', description: '' }));
        }
    }).listen(0);
    t.after(() => {
        server.close();
    });
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    const sources = resolveSources([{ name: 'desk', entry: `http://localhost:${port}/desk` }]);
    assert.ok((await checkDevServices(port, sources, 3000)).every(({ ready }) => ready));
    assert.equal(hostVisits, 1);
    assert.equal(attempts, 2);
});
