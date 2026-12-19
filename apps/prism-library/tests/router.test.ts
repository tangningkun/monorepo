import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory } from 'vue-router';
import { readdirSync } from 'node:fs';
import { examples, library } from '../src/catalog';
import { gallery } from '../src/examples/gallery';
import { exampleApi } from '../src/examples/api';
import { createAppRouter } from '../src/router';

test('组件示例、综合演示和图标页分别支持独立子目录和嵌入深链', () => {
    const standalone = createAppRouter({ basePath: '/assets/library/' }, createMemoryHistory);
    const host = {
        modules: [],
        openModule() {},
        notify() {},
        navigation: {
            version: 1 as const,
            current: () => '/ui/input?q=1#api',
            subscribe: () => () => {},
            navigate() {},
        },
    };
    const embedded = createAppRouter({ basePath: '/ui', host });
    assert.equal(embedded.options.history.location, '/ui/input?q=1#api');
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

test('组件页关联真实、唯一的双语场景和公开用法，复杂组件提供五个场景', () => {
    const complex = new Set([
        'form',
        'data-grid',
        'select',
        'tree-select',
        'cascader',
        'date-picker',
        'dialog',
        'confirm-dialog',
    ]);
    const files = new Set(
        readdirSync(new URL('../src/examples/demos/', import.meta.url)).filter((file) => file.endsWith('-demo.vue')),
    );
    for (const { id } of examples) {
        const scenarios = gallery[id];
        assert.ok(scenarios.length >= (complex.has(id) ? 5 : 3) && scenarios.length <= 5, id);
        const { usage, props } = exampleApi[id];
        assert.ok(usage.title && usage.titleEn && props.length, id);
        for (const { file, title, titleEn, description, descriptionEn } of scenarios) {
            if (['form', 'drawer', 'message', 'radio-group', 'textarea'].includes(id)) {
                assert.ok(file.startsWith(`${id}-`), file);
            }
            assert.ok(files.delete(`${file}.vue`), `场景文件不存在或重复: ${file}`);
            assert.ok(
                [title, titleEn, description, descriptionEn].every((value) => value.trim()),
                file,
            );
        }
    }
    assert.deepEqual([...files], []);
});
