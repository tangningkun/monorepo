import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSSRApp, defineComponent, h, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createServer } from 'vite';
import { iconNames } from '../../../packages/ui/icons';
import { filterIcons, iconCatalog, iconCategories } from '../src/icon-catalog';

test('图标元数据完整覆盖注册表，支持中英关键词、分类和来源组合检索', () => {
    assert.deepEqual(iconCatalog.map(({ name }) => name).sort(), [...iconNames].sort());
    assert.equal(new Set(iconCatalog.map(({ name }) => name)).size, iconCatalog.length);
    assert.ok(filterIcons('权限', 'identity', 'Lucide').some(({ name }) => name === 'shield-user'));
    assert.ok(filterIcons('  ROLE  permissions ', 'identity', 'Lucide').some(({ name }) => name === 'shield-user'));
    assert.deepEqual(filterIcons('权限', 'files', 'all'), []);
    assert.deepEqual(filterIcons('不存在的图标', 'all', 'all'), []);
    assert.ok(filterIcons('报表', 'analytics', 'Iconify').some(({ name }) => name === 'mdi:file-chart-outline'));
    assert.deepEqual(
        filterIcons('svg', 'all', 'Prism').map(({ name }) => name),
        ['prism'],
    );
    for (const { id } of iconCategories) {
        assert.ok(filterIcons('', id, 'all').length > 0, id);
    }
    assert.equal(filterIcons('', 'all', 'all').length, iconNames.length);
});

test('所有注册图标和本地 SVG 组件可离线渲染，尺寸、可访问性与旧名称降级保持兼容', async () => {
    const server = await createServer({
        root: fileURLToPath(new URL('..', import.meta.url)),
        configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)),
        logLevel: 'error',
        server: { middlewareMode: true },
        appType: 'custom',
    });
    try {
        const { default: sysUiIcon } = (await server.ssrLoadModule(
            fileURLToPath(new URL('../../../packages/ui/sys-ui-icon.vue', import.meta.url)),
        )) as { default: Component };
        const render = (props: Record<string, unknown>) =>
            renderToString(createSSRApp({ render: () => h(sysUiIcon, props) }));
        for (const name of iconNames) {
            const svg = await render({ name, size: 32 });
            assert.match(svg, /^<svg\s/, name);
            assert.match(svg, /width="32"/, name);
            assert.match(svg, /height="32"/, name);
            assert.match(svg, /viewBox="0 0 24 24"/, name);
            assert.match(svg, /aria-hidden="true"/, name);
            assert.match(svg, /focusable="false"/, name);
            assert.match(svg, /currentColor/, name);
            assert.doesNotMatch(svg, /<script|<foreignObject|\son\w+=|https?:\/\/(?!www\.w3\.org)/i, name);
        }
        const custom = defineComponent({
            setup: () => () => h('svg', { viewBox: '0 0 32 32' }, [h('path', { d: 'M0 0h32v32H0Z' })]),
        });
        const svg = await render({ icon: custom, name: 'home', size: 'xl' });
        assert.match(svg, /viewBox="0 0 32 32"/);
        assert.match(svg, /width="var\(--m-icon-xl\)"/);
        assert.doesNotMatch(svg, /size="/);
        assert.equal(await render({ name: '__proto__' }), await render({ name: 'grid' }));
        assert.equal(await render({ name: 'unregistered-icon' }), await render({ name: 'grid' }));
    } finally {
        await server.close();
    }
});
