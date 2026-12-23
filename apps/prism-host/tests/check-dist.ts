import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { manifest } from '../src/modules/manifest';
import { parseRegistration, resolveSources } from '../src/modules/registry';

const apps = new URL('../../', import.meta.url);
const sources = resolveSources(manifest({}));

/** 复用宿主注册校验，同时统计本地 HTML 直接引用的入口和预加载 JS，不请求任何服务。 */
function checkBuild(name: string) {
    const dist = new URL(`${name}/dist/`, apps);
    const html = readFileSync(new URL('index.html', dist), 'utf8');
    const source = sources.find((item) => item.name === name);
    let pages: number | undefined;
    if (source) {
        const data: unknown = JSON.parse(readFileSync(new URL('prism.manifest.json', dist), 'utf8'));
        pages = parseRegistration(source, data).pages.length;
    }

    const assets = new URL('assets/', dist);
    const scripts = new Set(readdirSync(assets).filter((file) => file.endsWith('.js')));
    // Host 使用 script src，Qiankun 子应用使用动态 import，href 只用于预加载。
    const links = [...html.matchAll(/(src=|href=|import\()['"][^'"]*\/assets\/([^/'"]+\.js)['"]/g)];
    assert.ok(
        links.some(([, kind]) => kind !== 'href='),
        `${name} 的 index.html 缺少 JS 入口`,
    );
    const initial = new Set(links.map(([, , file]) => file));
    let bytes = 0;
    let gzip = 0;
    for (const file of initial) {
        assert.ok(scripts.has(file), `${name} 的 index.html 引用了不存在的 assets/${file}`);
        const content = readFileSync(new URL(file, assets));
        assert.ok(content.length, `${name} 的 assets/${file} 为空`);
        bytes += content.length;
        gzip += gzipSync(content).length;
    }
    return {
        app: name,
        pages: pages ?? '—',
        jsFiles: scripts.size,
        htmlJsFiles: initial.size,
        htmlJsBytes: bytes,
        htmlJsGzip: gzip,
    };
}

console.table(['prism-host', ...sources.map(({ name }) => name)].map(checkBuild));
