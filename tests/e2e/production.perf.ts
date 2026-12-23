import { expect, test, type Page } from '@playwright/test';
import { cpus, totalmem } from 'node:os';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { checkVirtualGrid } from './grid-budget';
import { checkMount, observeMounts } from './mount-probe';

const library = 'http://127.0.0.1:5384';
const host = 'http://127.0.0.1:5380';
const apps = ['host', 'workbench', 'analytics', 'tasks', 'library'];

test.afterEach(async ({ page }) => {
    expect(await page.pageErrors()).toEqual([]);
});

/** 在浏览器内等待一次完整绘制机会，排除测试驱动与浏览器往返时间。 */
function afterPaint() {
    return new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

/** 一次性读取表格的可见值，避免逐个单元格与浏览器通信影响下一轮采样。 */
function readCells(rows: Element[]) {
    return rows.map((row) => Array.from(row.querySelectorAll('td'), (cell) => cell.textContent?.trim()));
}

/** 只统计实际成功加载的独立 JS，按生产构建的模块索引识别延迟能力，避免依赖哈希名。 */
function collectScripts(page: Page) {
    const requests = new Map<string, { app: string; tags: string[]; bytes: number; gzip: number }>();
    const indexes = new Map<string, Record<string, string[]>>();
    let runtimeLoads = 0;
    page.on('response', (response) => {
        const url = new URL(response.url());
        const app = apps[Number(url.port) - 5380];
        if (url.hostname !== '127.0.0.1' || !app || !url.pathname.endsWith('.js')) {
            return;
        }
        expect(response.status(), url.href).toBe(200);
        const root = join('.local', 'production', `prism-${app}`);
        if (!indexes.has(app)) {
            indexes.set(app, JSON.parse(readFileSync(join(root, 'prism-chunks.json'), 'utf8')));
        }
        const path = url.pathname.slice(1);
        const tags = indexes.get(app)![path];
        expect(tags, path).toBeDefined();
        if (tags.includes('runtime')) {
            runtimeLoads++;
        }
        if (requests.has(url.href)) {
            return;
        }
        const content = readFileSync(join(root, path));
        requests.set(url.href, { app, tags, bytes: content.length, gzip: gzipSync(content).length });
    });
    /** 主内容就绪后等两帧，输出当前来源累计脚本体积及包含的异步模块。 */
    async function report(stage: string, app: string) {
        await page.evaluate(afterPaint);
        const files = [...requests.values()].filter((item) => item.app === app);
        const tags = [...new Set(files.flatMap((item) => item.tags))];
        console.log(stage, {
            files: files.length,
            bytes: files.reduce((sum, file) => sum + file.bytes, 0),
            gzip: files.reduce((sum, file) => sum + file.gzip, 0),
            tags,
        });
        expect(tags).toEqual(expect.arrayContaining(['entry', 'preload']));
        return tags;
    }
    return { report, requests, runtimeLoads: () => runtimeLoads };
}

/** 只为本用例响应现有 HTTP 会话契约，不启用开发身份，不连接任何后端。 */
async function prepareHost(page: Page, signedIn = true) {
    await page.route(`${host}/test/current`, (route) => {
        expect(route.request().method()).toBe('GET');
        return route.fulfill({
            json: signedIn
                ? {
                      user: { id: 'performance', displayName: 'Performance' },
                      roles: [],
                      permissions: [
                          'prism-workbench:home',
                          'prism-analytics:overview',
                          'prism-tasks:list',
                          'tasks.create',
                          'prism-library:demo',
                      ],
                  }
                : null,
        });
    });
    await page.route(`${host}/test/logout`, (route) => {
        expect(route.request().method()).toBe('POST');
        signedIn = false;
        return route.fulfill({ status: 204 });
    });
}

for (const [app, path, ready] of [
    ['host', '/login', 'form.login-form'],
    ['workbench', '/home', '.dashboard'],
    ['analytics', '/overview', '.pa-chart'],
    ['tasks', '/list', '.tasks-list'],
    ['library', '/icons', '.icon-tile'],
    ['library', '/controls', '.controls-library .ant-pagination'],
]) {
    test(`生产独立首屏 ${app} ${path}`, async ({ page }) => {
        const { report, requests } = collectScripts(page);
        if (app === 'host') {
            await prepareHost(page, false);
        }
        await page.goto(`http://127.0.0.1:${5380 + apps.indexOf(app)}${path}`);
        await expect(page.locator(ready).first()).toBeVisible();
        const tags = await report(`${app} ${path}`, app);
        expect([...requests.values()].every((item) => item.app === app)).toBe(true);
        expect(tags.filter((tag) => ['runtime', 'source'].includes(tag))).toEqual([]);
        if (app === 'tasks') {
            expect(tags).not.toContain('calendar');
        }
    });
}

test('生产按需分包：基础按钮页不加载表格实现、业务数据或示例源码', async ({ page }) => {
    const { report, requests } = collectScripts(page);
    await page.goto(`${library}/button`);
    await expect(page.locator('.example-preview > button:first-child')).toHaveCount(2);
    await expect(page.locator('#button-form-demo form')).toBeVisible();
    const first = await report('Library /button', 'library');
    expect(first.filter((tag) => ['grid', 'mock', 'xlsx', 'source', 'button'].includes(tag))).toEqual([]);
    expect([...requests.values()].every((item) => item.app === 'library')).toBe(true);
    const before = requests.size;
    await page.locator('#button-demo .source-actions [aria-expanded]').click();
    await expect(page.locator('#button-demo pre')).toContainText('<script setup');
    expect(await report('Library +source', 'library')).toContain('button');
    expect(requests.size - before).toBe(1);
});

test('生产按需分包：语言、偏好、微应用运行时和任务日期', async ({ page }) => {
    const { report, requests } = collectScripts(page);
    await prepareHost(page);
    await page.goto('/');
    await expect(page.locator('.home-page')).toBeVisible();
    const home = await report('Host /', 'host');
    expect([...requests.values()].every((item) => item.app === 'host')).toBe(true);
    expect(home.filter((tag) => ['menu', 'appearance', 'runtime'].includes(tag))).toEqual([]);
    await page.getByRole('button', { name: '切换语言' }).click();
    await expect(page.getByRole('menuitem', { name: 'English' })).toBeVisible();
    const menu = await report('Host +menu', 'host');
    expect(menu).toContain('menu');
    expect(menu).not.toContain('appearance');
    await page.getByRole('button', { name: '切换语言' }).click();
    await page.getByRole('button', { name: '偏好设置', exact: true }).click();
    await expect(page.getByRole('dialog').getByRole('combobox', { name: '字体大小' })).toBeVisible();
    const settings = await report('Host +appearance', 'host');
    expect(settings).toContain('appearance');
    expect(settings).not.toContain('runtime');
    await page.getByRole('dialog').locator('.ant-modal-close').click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.getByRole('navigation', { name: '应用导航' }).getByRole('button', { name: '任务清单' }).click();
    await page.getByRole('navigation', { name: '应用导航' }).getByRole('link', { name: '任务列表' }).click();
    const open = page.getByRole('button', { name: '详细设置' });
    await expect(open).toBeVisible();
    expect(await report('Host +runtime', 'host')).toContain('runtime');
    expect(await report('Tasks /list', 'tasks')).not.toContain('calendar');
    await open.click();
    await expect(page.getByRole('dialog').locator('.ant-picker')).toBeVisible();
    expect(await report('Tasks +calendar', 'tasks')).toContain('calendar');
});

test('生产五万行：首中尾、部分行、键盘焦点与选中键', async ({ page }) => {
    const { report } = collectScripts(page);
    await page.goto(`${library}/data-grid`);
    await expect(page.locator('#data-grid-virtual-demo .is-virtual')).toBeVisible();
    expect(await report('Library /data-grid', 'library')).toContain('grid');
    console.log('实际数据行', await checkVirtualGrid(page.locator('#data-grid-virtual-demo')));
});

test('生产一万行十二列：搜索、双列排序、分页与渲染 P95', async ({ page, browser }) => {
    console.log(browser.version(), cpus()[0].model, `${(totalmem() / 2 ** 30).toFixed(1)} GiB`, page.viewportSize());
    await page.goto(`${library}/benchmark/tests/grid-benchmark.html`);
    const input = page.getByRole('searchbox');
    const root = page.locator('#app');
    const rows = root.locator('tbody tr[data-index]');
    const times: number[] = [];
    for (let i = 0; i < 35; i++) {
        const term = i % 2 ? 'east' : 'west';
        await input.fill(term);
        await input.press('Enter');
        await expect(root).toHaveAttribute('data-search', term);
        const elapsed = Number(await root.getAttribute('data-elapsed'));
        expect(elapsed).toBeGreaterThan(0);
        if (i >= 5) {
            times.push(elapsed);
        }
        await expect(rows).toHaveCount(50);
        const cells = await rows.evaluateAll(readCells);
        const firstId = i % 2 ? 9979 : 9996;
        expect(
            cells.every(
                (row, index) =>
                    row.length === 12 && Number(row[0]) === firstId - index * 34 && row[1] === '0' && row[11] === term,
            ),
        ).toBe(true);
    }
    times.sort((a, b) => a - b);
    const p95 = times[Math.ceil(times.length * 0.95) - 1];
    console.log('查询到绘制 (ms)', { samples: times.length, median: (times[14] + times[15]) / 2, p95 });
    expect(p95).toBeLessThanOrEqual(200);
});

test('生产工作区连续切换 20 次，释放业务订阅、计时、弹窗和旧请求', async ({ page }) => {
    await prepareHost(page);
    // 从中午开始正常走时，避开午夜换日，同时保留 Vue 冒泡事件所需的时间差。
    await page.clock.setSystemTime(new Date(2026, 5, 15, 12));
    await page.addInitScript(observeMounts);
    const { runtimeLoads } = collectScripts(page);
    const cdp = await page.context().newCDPSession(page);
    /** 同一页面完成绘制后执行 GC，单独记录全页堆、节点、事件监听与已离开的弱引用根。 */
    async function sample(stage: string) {
        await page.evaluate(afterPaint);
        await cdp.send('HeapProfiler.collectGarbage');
        const counters = await cdp.send('Memory.getDOMCounters');
        const heap = await cdp.send('Runtime.getHeapUsage');
        const state = await page.evaluate(() => window.prismSample());
        console.log(stage, { heapMiB: +(heap.usedSize / 2 ** 20).toFixed(2), ...counters, ...state });
    }
    /** 等待跨帧动画和事件释放短时引用，不能依赖退出登录才能清理旧微应用。 */
    async function checkReleased(stage: string) {
        await checkMount(page, '', 20);
        await expect
            .poll(
                async () => {
                    await cdp.send('HeapProfiler.collectGarbage');
                    return page.evaluate(() => window.prismSample().retained);
                },
                { timeout: 8000, intervals: [200, 500, 1000] },
            )
            .toBe(0);
        await sample(stage);
    }
    await page.goto('/');
    await expect(page.locator('.home-page')).toBeVisible();
    await expect(page.getByRole('button', { name: '微应用诊断' })).toHaveCount(0);
    const nav = page.getByRole('navigation', { name: '应用导航' });
    for (const name of ['工作台', '数据看板', '任务清单', '组件库', '反馈与展示']) {
        await nav.getByRole('button', { name, exact: true }).click();
    }
    await checkMount(page, '', 0);
    expect(runtimeLoads()).toBe(0);
    const pages = {
        workbench: ['应用总览', '.dashboard'],
        analytics: ['趋势分析', '.pa-chart'],
        library: ['对话框', '#dialog-nested-demo .example-preview button'],
        tasks: ['任务列表', '.tasks-list'],
    };
    // 两轮中各一次带弹窗后退、再从双层对话框前进，避免强制点击遮罩后面的导航。
    const sequence = [
        'workbench',
        'analytics',
        'library',
        'tasks',
        'library',
        'tasks',
        'workbench',
        'analytics',
    ] as const;
    for (let i = 0; i < 20; i++) {
        const step = i % sequence.length;
        const app = sequence[step];
        const [link, ready] = pages[app];
        if (step === 4) {
            await page.goBack();
        } else if (step === 5) {
            await page.goForward();
        } else {
            await nav.getByRole('link', { name: link, exact: true }).click();
        }
        await expect(page.locator(`#micro-container ${ready}`)).toBeVisible();
        await checkMount(page, app, i + 1);
        if (app === 'tasks') {
            await sample(`Tasks #${i + 1}`);
            await page.getByRole('button', { name: '详细设置' }).click();
            await expect(page.getByRole('dialog').locator('.ant-picker')).toBeVisible();
            if (step !== 3 || i === 19) {
                await page.getByRole('dialog').getByRole('textbox', { name: '任务标题' }).press('Escape');
                await expect(page.getByRole('dialog')).toBeHidden();
            }
        } else if (step === 4) {
            await page
                .locator('#dialog-nested-demo')
                .getByRole('button', { name: /全屏预览/ })
                .click();
            await page.getByRole('dialog').getByRole('button', { name: '阅读偏好' }).click();
            await page.getByRole('button', { name: '了解详情' }).click();
            await expect(page.getByRole('dialog', { name: '离线阅读' })).toBeVisible();
        }
    }
    await nav.getByRole('link', { name: '首页', exact: true }).click();
    await expect(page.locator('.home-page')).toBeVisible();
    await checkReleased('Host');
    await page.getByRole('button', { name: '退出登录', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '退出登录' }).click();
    await expect(page.locator('form.login-form')).toBeVisible();
    await checkReleased('Login');
    expect(runtimeLoads()).toBe(1);
});
