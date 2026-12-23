import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory } from 'vue-router';
import { existsSync, readdirSync } from 'node:fs';
import { examples, library, templates } from '../src/catalog';
import { gallery } from '../src/examples/gallery';
import { iconCatalog } from '../src/pages/icons/catalog';
import { exampleApi } from '../src/examples/api';
import { createAppRouter } from '../src/router';

test('组件示例、综合演示和图标页分别支持独立子目录和嵌入深链', () => {
    const standalone = createAppRouter({ basePath: '/assets/library/' }, createMemoryHistory);
    /** 只验证宿主提供的初始深链，不执行出站导航和通知。 */
    const noop = () => {};
    const host = {
        modules: [],
        openModule: noop,
        notify: noop,
        navigation: {
            version: 1 as const,
            current: () => '/ui/input?q=1#api',
            subscribe: () => noop,
            navigate: noop,
        },
    };
    const embedded = createAppRouter({ basePath: '/ui', host });
    assert.equal(embedded.options.history.location, '/ui/input?q=1#api');
    const icons = new Set<string>(iconCatalog.map(({ name }) => name));
    for (const { id, icon } of [...library.groups, ...library.pages]) {
        assert.ok(icons.has(icon), `未注册的页面图标: ${id} / ${icon}`);
    }
    const paths = new Set<string>();
    for (const { id, path } of library.pages) {
        assert.equal(standalone.resolve({ name: id }).href, `/assets/library/${path}`);
        const route = embedded.resolve(`/ui/${path}`);
        assert.equal(route.name, id);
        assert.equal(typeof route.matched.at(-1)?.components?.default, 'function');
        paths.add(path);
    }
    assert.equal(paths.size, library.pages.length);
    for (const path of ['form', 'radio-group', 'textarea', 'drawer', 'message']) {
        assert.ok(paths.has(path));
    }
    standalone.dispose();
    embedded.dispose();
});

test('企业模板各有独立视图，保留导航分组且不进入组件详情和独立预览', (t) => {
    const router = createAppRouter({ basePath: '/assets/library/' }, createMemoryHistory);
    t.after(router.dispose);
    const exampleView = router.resolve({ name: 'input' }).matched.at(-1)?.components?.default;
    const templateViews = new Set<unknown>();
    for (const { id, title, titleEn, group } of templates) {
        const route = router.resolve({ name: id, query: { preview: 'input-demo' } });
        const view = route.matched.at(-1)?.components?.default;
        assert.equal(group, 'templates');
        assert.ok(title && titleEn);
        assert.ok(existsSync(new URL(`../src/pages/${id}/index.vue`, import.meta.url)), id);
        assert.ok(typeof view === 'function' && view !== exampleView && !templateViews.has(view), id);
        templateViews.add(view);
        assert.ok(!(id in gallery) && !(id in exampleApi), id);
    }
    assert.equal(library.defaultId, 'controls');
});

test('组件页关联真实、唯一的双语场景和公开用法，复杂组件提供五个场景', () => {
    const complex = new Set([
        'form',
        'data-grid',
        'select',
        'tree-select',
        'tree',
        'remote-select',
        'paged-query',
        'cascader',
        'date-picker',
        'dialog',
        'confirm-dialog',
    ]);
    const files = new Set(
        readdirSync(new URL('../src/examples/demos/', import.meta.url)).filter((file) => file.endsWith('-demo.vue')),
    );
    const ids = examples.map(({ id }) => id).sort();
    assert.deepEqual(Object.keys(exampleApi).sort(), ids);
    assert.deepEqual(Object.keys(gallery).sort(), ids);
    for (const { id } of examples) {
        const scenarios = gallery[id];
        assert.ok(scenarios.length >= (complex.has(id) ? 5 : 3) && scenarios.length <= 5, id);
        const { usage, props } = exampleApi[id];
        assert.ok(usage.title && usage.titleEn && props.length, id);
        for (const { file, title, titleEn, description, descriptionEn } of scenarios) {
            assert.ok(file.startsWith(`${id}-`), file);
            assert.ok(files.delete(`${file}.vue`), `场景文件不存在或重复: ${file}`);
            assert.ok(
                [title, titleEn, description, descriptionEn].every((value) => value.trim()),
                file,
            );
        }
    }
    assert.deepEqual([...files], []);
});
