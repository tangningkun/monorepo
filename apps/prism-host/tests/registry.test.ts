import assert from 'node:assert/strict';
import test from 'node:test';
import {
    canonicalModulePath,
    createRegistry,
    matchesPath,
    parseRegistration,
    resolveSources,
} from '../src/modules/registry';

const first = {
    name: 'demo',
    title: '工作台',
    description: '',
    entry: 'https://demo.example.com',
    defaultPage: 'home',
};
const second = { ...first, name: 'demo-next', basePath: '/reports', defaultPage: 'list/today' };

test('禁用首个应用后，导航、注册列表和首页都只使用启用项', () => {
    const registry = createRegistry([{ ...first, enabled: false }, second]);
    assert.deepEqual(
        registry.modules.map((item) => item.name),
        [second.name],
    );
    assert.equal(registry.defaultPath, '/reports/list/today');
    assert.equal(registry.modules[0].entry, 'https://demo.example.com/');
});

test('全部禁用时不生成重定向', () => {
    const registry = createRegistry([{ ...first, enabled: false }]);
    assert.equal(registry.modules.length, 0);
    assert.equal(registry.defaultPath, undefined);
});

test('子路由匹配使用完整路径段，名称相似的应用不会被同时激活', () => {
    const { modules, defaultPath } = createRegistry([
        first,
        { ...second, basePath: undefined, defaultPage: undefined },
    ]);
    /** 返回路径命中的全部模块，用于发现前缀重叠导致的重复激活。 */
    const active = (path: string) => modules.filter((item) => matchesPath(item.basePath, path));
    assert.equal(defaultPath, '/app/demo/home');
    assert.deepEqual(active('/app/demo/hello/detail'), [modules[0]]);
    assert.deepEqual(active('/app/demo-next'), [modules[1]]);
    assert.deepEqual(active('/app/demo-other'), []);
});

test('拒绝重复名称、重复前缀和双向嵌套的路由', () => {
    assert.throws(() => createRegistry([first, first]), /name/);
    for (const basePath of ['/app/demo', '/app', '/app/demo/more']) {
        assert.throws(() => createRegistry([first, { ...second, basePath }]), /冲突/);
    }
});

test('旧前缀只重定向启用模块，保留编码路径并排除相似前缀', () => {
    const desk = { ...first, basePath: '/desk', legacyBasePath: '/old/desk' };
    const { modules } = createRegistry([desk, { ...second, enabled: false, legacyBasePath: '/old/reports' }]);
    assert.equal(canonicalModulePath('/old/desk', modules), '/desk');
    assert.equal(canonicalModulePath('/old/desk/items/a%2Fb', modules), '/desk/items/a%2Fb');
    assert.equal(canonicalModulePath('/desk/home', modules), '/desk/home');
    assert.equal(canonicalModulePath('/old/desk-next', modules), undefined);
    assert.equal(canonicalModulePath('/old/reports', modules), undefined);
});

test('旧前缀不能占用登录页或与任一新旧前缀重叠', () => {
    for (const legacyBasePath of ['', '/login/admin', '/system', '/system/users', '/old/:page', '/demo/']) {
        assert.throws(() => createRegistry([{ ...first, legacyBasePath }]), /legacyBasePath/);
    }
    const desk = { ...first, legacyBasePath: '/old/desk' };
    assert.throws(() => createRegistry([{ ...first, legacyBasePath: '/app/demo' }]), /冲突/);
    assert.throws(() => createRegistry([desk, { ...second, basePath: '/old' }]), /冲突/);
    assert.throws(() => createRegistry([second, { ...desk, legacyBasePath: '/reports/items' }]), /冲突/);
    assert.throws(() => createRegistry([desk, { ...second, legacyBasePath: '/old/desk' }]), /冲突/);
});

test('构建前拒绝非法入口和会改变路由含义的路径', () => {
    assert.throws(() => createRegistry([{ ...first, entry: 'file:///demo' }]), /entry/);
    assert.throws(() => createRegistry([{ ...first, defaultPage: '../other' }]), /defaultPage/);
    for (const basePath of ['/app/:id', '/login', '/login/detail', '/system', '/system/users']) {
        assert.throws(() => createRegistry([{ ...first, basePath }]), /basePath/);
    }
    assert.throws(() => resolveSources([{ ...first, name: 'prism-system' }]), /name/);
});

const [source] = resolveSources([{ name: 'docs', entry: 'https://app.example.com/docs', pinned: true }]);
const page = { id: 'home', path: 'read/me', title: '指南' };
const metadata = { version: 1, name: 'docs', title: '组件库', description: '示例' };

test('注册只接收展示信息；直属页、分组和组内页面按顺序展示，默认页不由排序推断', () => {
    const module = parseRegistration(source, {
        ...metadata,
        entry: 'https://other.example.com/',
        basePath: '/other',
        pinned: false,
        catalog: {
            defaultId: 'home',
            groups: [
                { id: 'a', title: 'A', order: 20 },
                { id: 'b', title: 'B', order: 10 },
            ],
            pages: [
                { ...page, group: 'a', order: 30 },
                { ...page, id: 'two', path: 'two', group: 'b', order: 20 },
                { ...page, id: 'one', path: 'one', group: 'b', order: 10 },
                { ...page, id: 'top', path: 'top', order: 40 },
            ],
        },
    });
    assert.equal(module.entry, 'https://app.example.com/docs/');
    assert.equal(module.path, '/app/docs/read/me');
    assert.deepEqual(
        module.pages.map((item) => item.key),
        ['docs:top', 'docs:one', 'docs:two', 'docs:home'],
    );
    assert.deepEqual(
        module.pages.filter((item) => item.pinned).map((item) => item.path),
        [module.path],
    );
});

test('拒绝注册名、版本或内容不合法的清单，不把无效多页面应用降级为单页', () => {
    const catalog = { defaultId: 'home', pages: [page] };
    for (const invalid of [
        { name: 'other' },
        { version: 2 },
        { title: ' ' },
        { description: null },
        { catalog: null },
        { catalog: { ...catalog, defaultId: 'missing' } },
        { catalog: { ...catalog, groups: [page, page] } },
        { catalog: { ...catalog, pages: [null, page] } },
        { catalog: { ...catalog, pages: [page, { ...page, path: 'two' }] } },
        { catalog: { ...catalog, pages: [page, { ...page, id: 'two' }] } },
        { catalog: { ...catalog, pages: [{ ...page, group: 'unknown' }] } },
        { catalog: { ...catalog, pages: [{ ...page, order: 'first' }] } },
        { catalog: { ...catalog, pages: [{ ...page, path: '../other' }] } },
    ]) {
        assert.throws(() => parseRegistration(source, { ...metadata, ...invalid }));
    }
});
