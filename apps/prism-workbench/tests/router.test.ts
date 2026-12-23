import assert from 'node:assert/strict';
import test from 'node:test';
import { createMemoryHistory } from 'vue-router';
import { createAppRouter } from '../src/router';

test('嵌入时子路由写入历史的路径与宿主地址一致，包含自定义前缀、查询参数和锚点', () => {
    /** 路由测试只提供宿主契约，不打开外部模块或显示通知。 */
    const noop = () => {};
    const host = { modules: [], openModule: noop, notify: noop };
    const router = createAppRouter({ basePath: '/desk/main', host }, createMemoryHistory);
    const about = router.resolve({ name: 'about', query: { tab: 'debug' }, hash: '#info' });
    assert.equal(about.fullPath, '/desk/main/about?tab=debug#info');
    assert.equal(about.href, about.fullPath);
    assert.equal(router.resolve(about.fullPath).name, 'about');
    assert.equal(router.resolve('/desk/main/controls').name, undefined);
    assert.equal(router.resolve('/desk/main/schedule?from=home#today').name, 'schedule');
});

test('独立部署在子目录时，资源目录只作为 history 基址添加一次', () => {
    const router = createAppRouter({ basePath: '/tools/workbench/' }, createMemoryHistory);
    const hello = router.resolve({ name: 'hello' });
    assert.equal(hello.fullPath, '/hello');
    assert.equal(hello.href, '/tools/workbench/hello');
    assert.equal(router.resolve({ name: 'home' }).href, '/tools/workbench/home');
    assert.equal(router.resolve({ name: 'schedule' }).href, '/tools/workbench/schedule');
    const about = router.resolve({ name: 'about', query: { tab: 'debug' }, hash: '#info' });
    assert.equal(about.href, '/tools/workbench/about?tab=debug#info');
    assert.equal(router.resolve(about.fullPath).name, 'about');
    router.dispose();
});
