import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const appEntries = new Set(['main.ts', 'app.vue', 'vite-env.d.ts', 'catalog.ts']);
const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const errors = [];

/** 只遍历源码，保留语言代码、类型声明和 Sass 局部文件的命名约定。 */
function checkNames(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) {
            checkNames(path);
        } else if (!/\.(?:vue|tsx?|css|scss)$/.test(entry.name) || entry.name === 'zh-CN.ts') {
            continue;
        }
        const name = entry.isDirectory() ? entry.name : entry.name.replace(/(?:\.d)?\.\w+$/, '');
        const stem = entry.name.endsWith('.scss') ? name.replace(/^_/, '') : name;
        if (!kebabCase.test(stem)) {
            errors.push(`${path}：源码文件和目录使用小写短横线命名`);
        }
    }
}

/** 应用根只保留启动和注册契约；单页应用不必创建空的 pages 目录。 */
function checkApp(src) {
    for (const entry of readdirSync(src, { withFileTypes: true })) {
        if (!entry.isDirectory() && !appEntries.has(entry.name)) {
            errors.push(`${join(src, entry.name)}：请按职责移入页面、语言、样式或功能目录`);
        }
    }
    const pages = join(src, 'pages');
    if (existsSync(pages)) {
        for (const page of readdirSync(pages)) {
            const view = join(pages, page, 'index.vue');
            if (!statSync(view, { throwIfNoEntry: false })?.isFile()) {
                errors.push(`${view}：路由页面应放在 pages/<page>/index.vue`);
            }
        }
    }
}

/** 检查运行时包的主入口和每个显式子入口，避免目录搬迁后仍导出旧路径。 */
function checkPackage(directory) {
    const manifest = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
    const entries = typeof manifest.exports === 'string' ? { '.': manifest.exports } : manifest.exports;
    if (entries?.['.'] !== './src/index.ts') {
        errors.push(`${directory}：请通过 exports 公开 ./src/index.ts`);
    }
    for (const target of Object.values(entries ?? {})) {
        if (
            typeof target !== 'string' ||
            !target.startsWith('./src/') ||
            !statSync(join(directory, target), { throwIfNoEntry: false })?.isFile()
        ) {
            errors.push(`${directory}：无效的公开入口 ${target}`);
        }
    }
}

for (const group of ['apps', 'packages']) {
    for (const item of readdirSync(group, { withFileTypes: true })) {
        if (!item.isDirectory() || (group === 'apps' && !item.name.startsWith('prism-'))) {
            continue;
        }
        const directory = join(group, item.name);
        if (!existsSync(join(directory, 'package.json'))) {
            continue;
        }
        const src = join(directory, 'src');
        if (!existsSync(src)) {
            errors.push(`${directory}：缺少 src 源码目录`);
            continue;
        }
        checkNames(src);
        if (group === 'apps') {
            checkApp(src);
        } else {
            checkPackage(directory);
        }
    }
}

if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
}
