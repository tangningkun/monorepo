import { basename, resolve } from 'node:path';
import { build, preview, type Plugin } from 'vite';
import { createViteConfig } from '../src/index';

const app = basename(process.cwd());
const outDir = resolve('../../.local/production', app);
const port = Number(process.env.VITE_PORT);

/** 仅在验收产物中记录模块归属，不向浏览器发布源码或绝对路径。 */
function chunkIndex(): Plugin {
    return {
        name: 'prism:measure-chunks',
        /** 用真实模块路径区分同名的原始源码、渲染组件和动态依赖，避免依赖文件哈希。 */
        generateBundle(_, bundle) {
            const tags: Record<string, string[]> = {};
            const rules = {
                runtime: /\/qiankun\/es\//,
                entry: /\/src\/main\.ts$/,
                preload: /\/node_modules\/(?:@vue\/runtime-core|@iconify\/vue)\//,
                menu: /\/ant-design-vue\/es\/menu\/index\.js$/,
                appearance: /\/prism-appearance\.vue(?:\?|$)/,
                calendar: /\/ant-design-vue\/es\/date-picker\/(?!locale\/)/,
                grid: /\/packages\/ui\/src\/grid\/(?:view|core)\//,
                gridMessages: /\/packages\/ui\/src\/grid\/messages\.ts$/,
                mock: /\/packages\/mock\/src\//,
                xlsx: /\/node_modules\/(?:xlsx|exceljs)\//,
                source: /-demo\.vue\?raw$/,
                button: /\/button-demo\.vue\?raw$/,
            };
            for (const chunk of Object.values(bundle)) {
                if (chunk.type !== 'chunk') {
                    continue;
                }
                const ids = Object.entries(chunk.modules)
                    .filter(([id, value]) => value.renderedLength || id === chunk.facadeModuleId)
                    .map(([id]) => id.replaceAll('\\', '/'));
                tags[chunk.fileName] = Object.entries(rules)
                    .filter(([, rule]) => ids.some((id) => rule.test(id)))
                    .map(([name]) => name);
            }
            this.emitFile({ type: 'asset', fileName: 'prism-chunks.json', source: JSON.stringify(tags) });
        },
    };
}

/** 独立构建每个应用，不覆盖发布 dist；另行编译查询基准，避免改变应用的分包。 */
async function serve() {
    if (!/^prism-(host|workbench|analytics|tasks|library)$/.test(app) || !Number.isInteger(port)) {
        throw new Error('请通过 pnpm test:performance 从应用目录启动');
    }
    await build({ logLevel: 'error', plugins: [chunkIndex()], build: { outDir, emptyOutDir: true } });
    if (app === 'prism-library') {
        const config = createViteConfig({ mode: 'production', command: 'build' });
        await build({
            ...config,
            configFile: false,
            logLevel: 'error',
            base: '/benchmark/',
            publicDir: false,
            build: {
                outDir: resolve(outDir, 'benchmark'),
                rollupOptions: { ...config.build?.rollupOptions, input: resolve('tests/grid-benchmark.html') },
            },
        });
    }
    await preview({
        configFile: false,
        build: { outDir },
        preview: { host: '127.0.0.1', port, strictPort: true, cors: { origin: 'http://127.0.0.1:5380' } },
    });
}

await serve();
