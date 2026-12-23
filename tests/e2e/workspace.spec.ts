import { expect, test, type Page } from '@playwright/test';

/** 通过开发页提供的填充操作登录，不在测试代码中维护凭据。 */
async function signIn(page: Page, readOnly = false) {
    await page.getByRole('button', { name: '一键填入' }).click();
    if (readOnly) {
        await page.getByLabel('用户名', { exact: true }).fill('reader');
    }
    await page.locator('form').getByRole('button', { name: '登录', exact: true }).click();
    await expect(page.getByRole('navigation', { name: '应用导航' })).toBeVisible();
}

/** 仅展开尚未打开的分支，通过宿主菜单切页，保留真实路由历史和 KeepAlive 边界。 */
async function navigateModule(page: Page, moduleName: string, link: string) {
    const nav = page.getByRole('navigation', { name: '应用导航' });
    const toggle = nav.getByRole('button', { name: moduleName, exact: true });
    if ((await toggle.getAttribute('aria-expanded')) === 'false') {
        await toggle.click();
    }
    await nav.getByRole('link', { name: link, exact: true }).click();
}

const runtimeRequest = /\/deps\/qiankun\.js(?:\?|$)/;

for (const readOnly of [false, true]) {
    test(`注册清单恢复时保留看板深链，${readOnly ? '只读账号仍无权加载' : '管理员原地进入'}`, async ({ page }) => {
        const path = '/tasks/board?tag=one&tag=two#today';
        const manifest = 'http://127.0.0.1:5373/prism.manifest.json';
        const outlet = page.locator('#micro-container');
        let entries = 0;
        page.on('request', (request) => {
            if (request.url() === 'http://127.0.0.1:5373/') {
                entries++;
            }
        });
        // 静态托管可能把缺失的注册文件回退到站点 HTML，即使返回 200 也应视为离线。
        await page.route(manifest, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
        await page.goto(path);
        await signIn(page, readOnly);
        await expect(page.getByRole('heading', { name: '当前应用暂时离线' })).toBeVisible();
        await expect(page).toHaveURL(path);
        await expect(outlet).toBeEmpty();
        expect(entries).toBe(0);
        const length = await page.evaluate(() => history.length);
        await page.unroute(manifest);
        await page.getByRole('button', { name: '重新检测' }).click();
        if (readOnly) {
            await expect(page.getByRole('heading', { name: '无权访问此页面' })).toBeVisible();
            await page.getByRole('button', { name: '微应用诊断' }).click();
            const diagnostics = page.getByRole('dialog', { name: '微应用诊断' });
            await expect(diagnostics.getByRole('region')).toHaveCount(1);
            await expect(diagnostics).toContainText('prism-tasks');
            await expect(diagnostics).not.toContainText('任务看板');
            await expect(outlet).toBeEmpty();
            expect(entries).toBe(0);
        } else {
            await expect(outlet.getByRole('heading', { name: '任务看板' })).toBeVisible();
            await expect(outlet.locator('#app')).toHaveCount(1);
            expect(entries).toBe(1);
        }
        await expect(page).toHaveURL(path);
        expect(await page.evaluate(() => history.length)).toBe(length);
    });
}

test('运行中断网、连续超时和无效清单后自动恢复深链，卸载缓存与弹窗', async ({ page }) => {
    const path = '/tasks/list?tag=one&tag=two#today';
    const outlet = page.locator('#micro-container');
    const search = outlet.getByRole('searchbox', { name: '搜索任务标题' });
    const menu = page.getByRole('navigation', { name: '应用导航' });
    const taskMenu = menu.getByRole('button', { name: '任务清单' });
    const tab = page.locator('.tabbar').getByRole('link', { name: '任务列表' });
    await page.goto(path);
    await signIn(page);
    await search.fill('未提交的筛选');
    await expect(tab).toBeVisible();
    const length = await page.evaluate(() => history.length);
    const overflow = await page.evaluate(() => document.body.style.overflow);
    await outlet.getByRole('button', { name: '详细设置' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const manifest = 'http://127.0.0.1:5373/prism.manifest.json';
    let attempts = 0;
    let timeouts = 0;
    page.on('requestfailed', (request) => {
        if (request.url() === manifest && request.failure()?.errorText === 'net::ERR_ABORTED') {
            timeouts++;
        }
    });
    await page.route(manifest, async (route) => {
        const attempt = ++attempts;
        if (attempt === 1) {
            await route.abort('internetdisconnected');
        } else if (attempt === 2 || attempt === 3) {
            // 让真实 fetch 等待发现器取消，不用固定延时模拟超时。
            await route.request().response();
        } else if (attempt === 4) {
            await route.fulfill({ contentType: 'application/json', body: '{' });
        } else {
            await route.fulfill({ json: { name: 'prism-tasks', version: 999 } });
        }
    });
    const offline = page.getByRole('heading', { name: '当前应用暂时离线' });
    await expect(offline).toBeVisible();
    await expect(page.getByText(/服务不可达/)).toBeVisible();
    await expect(outlet).toBeEmpty();
    await expect(page.locator('.ant-modal-wrap, .ant-modal-mask')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflow);
    await expect(taskMenu).toHaveCount(0);
    await expect(tab).toHaveCount(0);
    await expect(menu.getByRole('button', { name: '工作台' })).toBeVisible();
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox', { name: '搜索页面' }).fill('任务列表');
    const result = page.getByRole('option', { name: /任务列表/ });
    await expect(result).toHaveCount(0);
    await expect(page.getByText(/清单请求超时/)).toBeAttached();
    await expect(page.getByText(/清单 JSON 无效/)).toBeAttached();
    await expect(page.getByText(/注册协议版本或应用名称不匹配/)).toBeAttached();
    expect(attempts).toBeGreaterThanOrEqual(5);
    expect(timeouts).toBe(2);
    await expect(offline).toBeVisible();
    await expect(page).toHaveURL(path);
    await page.unroute(manifest);
    await expect(result).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(taskMenu).toBeVisible();
    await expect(tab).toBeVisible();
    await expect(search).toHaveValue('');
    await expect(outlet.locator('#app')).toHaveCount(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(path);
    expect(await page.evaluate(() => history.length)).toBe(length);
});

test('诊断分开显示清单和挂载，重新检测不重置当前应用，窄屏可访问', async ({ page }) => {
    const manifest = 'http://127.0.0.1:5373/prism.manifest.json';
    await page.route(manifest, (route) => route.fulfill({ status: 503, body: 'Private error' }));
    await page.goto('/library/input');
    await signIn(page);
    const input = page.locator('#input-demo input');
    await input.fill('保留草稿');
    await page.getByRole('button', { name: '微应用诊断' }).click();
    const dialog = page.getByRole('dialog', { name: '微应用诊断' });
    const tasks = dialog.getByRole('region', { name: 'prism-tasks' });
    const library = dialog.getByRole('region', { name: 'prism-library' });
    await expect(tasks).toContainText('HTTP 503');
    await expect(dialog).not.toContainText('Private error');
    await expect(library).toContainText('已挂载');
    await expect(library).toContainText('注册协议: 1');
    await expect(library).toContainText(/响应耗时: \d+ ms/);
    await page.unroute(manifest);
    await dialog.getByRole('button', { name: '重新检测' }).click();
    await expect(tasks).toContainText('HTTP 200');
    await expect(tasks).toContainText('未挂载');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: '微应用诊断' })).toBeFocused();
    await expect(input).toHaveValue('保留草稿');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByRole('button', { name: '更多工具' }).click();
    await page.getByRole('button', { name: '微应用诊断' }).click();
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    await expect(page).toHaveURL('/library/input');
});

test('嵌入组件目录避开宿主两种顶栏，独立预览只打开子应用地址', async ({ page }) => {
    const path = '/library/input?preview=button-demo';
    await page.goto(path);
    await signIn(page);
    const outline = page.getByRole('navigation', { name: '交互示例' });
    await expect(outline).toHaveCSS('position', 'sticky');
    await expect(page.locator('.scenario')).toHaveCount(4);
    await expect(page.locator('.library-nav')).toHaveCount(0);
    await expect(page.locator('.example-preview input')).toHaveCount(4);
    const length = await page.evaluate(() => history.length);
    for (const section of ['input-reveal-demo', 'input-edit-demo', 'api']) {
        if (section === 'input-edit-demo') {
            await page.getByRole('button', { name: '最大化内容区域' }).click();
        }
        const link = outline.locator(`[aria-controls="${section}"]`);
        await link.press('Enter');
        const target = page.locator(`#${section}`);
        await expect(target).toBeFocused();
        await expect(link).toHaveAttribute('aria-current', 'location');
        const header = (await page.locator('.workspace-header').boundingBox())!;
        const top = (await target.boundingBox())!.y;
        expect(top).toBeGreaterThanOrEqual(header.y + header.height);
        expect(Math.abs(top - (await outline.boundingBox())!.y)).toBeLessThan(2);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(outline.locator('[aria-current]')).toHaveAttribute('aria-controls', 'input-demo');
    const demo = page.locator('#input-demo');
    await demo.getByRole('searchbox').fill('原页面');
    const open = demo.getByRole('button', { name: /全屏预览/ });
    await open.click();
    const modal = page.getByRole('dialog', { name: '按回车搜索项目' });
    await expect(modal.getByRole('searchbox')).toHaveValue('原页面');
    await expect(modal.locator('.example-preview')).toHaveCSS('display', 'flex');
    await modal.getByRole('searchbox').fill('预览后');
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    const popup = page.waitForEvent('popup');
    await demo.getByRole('link', { name: /独立预览/ }).click();
    const preview = await popup;
    await expect(preview).toHaveURL('http://127.0.0.1:5374/input?preview=input-demo');
    await expect(preview.getByRole('searchbox')).toHaveValue('Prism');
    await preview.close();
    await expect(demo.getByRole('searchbox')).toHaveValue('预览后');
    await expect(page).toHaveURL(path);
    expect(await page.evaluate(() => history.length)).toBe(length);
});

test('其他来源下线和恢复只更新工作台快捷入口，不替换工作台实例', async ({ page }) => {
    await page.goto('/workbench/home');
    await signIn(page);
    const dashboard = page.locator('#micro-container .dashboard');
    const shortcut = dashboard.locator('.quick-access').getByRole('button', { name: '任务清单' });
    await expect(shortcut).toBeVisible();
    const original = await dashboard.elementHandle();
    const manifest = 'http://127.0.0.1:5373/prism.manifest.json';
    await page.route(manifest, (route) => route.fulfill({ json: { version: 1, name: 'other' } }));
    await expect(shortcut).toHaveCount(0);
    await expect(dashboard).toBeVisible();
    await page.unroute(manifest);
    await expect(shortcut).toBeVisible();
    expect(await original.evaluate((element) => element.isConnected)).toBe(true);
});

test('宿主首页不加载运行时，首次加载期间切页只挂载最新目标', async ({ page }) => {
    let downloads = 0;
    let taskEntries = 0;
    page.on('request', (request) => {
        if (runtimeRequest.test(request.url())) {
            downloads++;
        }
        if (request.url() === 'http://127.0.0.1:5373/') {
            taskEntries++;
        }
    });
    await page.goto('/');
    await signIn(page);
    await expect(page).toHaveURL('/');
    expect(downloads).toBe(0);

    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
        release = resolve;
    });
    await page.route(runtimeRequest, async (route) => {
        await gate;
        await route.continue();
    });
    try {
        await navigateModule(page, '任务清单', '任务列表');
        await expect.poll(() => downloads).toBe(1);
        await page.getByRole('navigation', { name: '应用导航' }).getByRole('link', { name: '首页' }).click();
        await expect(page).toHaveURL('/');
        await navigateModule(page, '数据看板', '趋势分析');
        await expect(page).toHaveURL(/\/analytics\/overview$/);
    } finally {
        release();
    }
    await expect(page.locator('#micro-container .pa-chart')).toBeVisible();
    expect(taskEntries).toBe(0);
    expect(downloads).toBe(1);
});

for (const entry of ['错误提示', '标签栏', '标签右键菜单']) {
    test(`首次下载运行时失败后可从${entry}刷新并恢复原深链`, async ({ page }) => {
        const path = '/tasks/list?from=retry#today';
        await page.goto(path);
        await page.route(runtimeRequest, (route) => route.abort(), { times: 1 });
        await signIn(page);
        await expect(page.getByRole('heading', { name: '任务清单加载失败' })).toBeVisible();
        await expect(page.locator('#micro-container')).toBeEmpty();
        const tabs = page.getByRole('navigation', { name: '页面标签' });
        if (entry === '错误提示') {
            await expect(page.getByText(/清单可用，但运行时/)).toBeVisible();
            await page.getByRole('button', { name: '微应用诊断' }).click();
            const tasks = page.getByRole('region', { name: 'prism-tasks' });
            await expect(tasks).toContainText('HTTP 200');
            await expect(tasks).toContainText('加载失败');
            await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
            await page.keyboard.press('Escape');
            await expect(page.getByRole('dialog')).toBeHidden();
            await page.getByRole('button', { name: '刷新重试' }).click();
        } else if (entry === '标签右键菜单') {
            await tabs.getByRole('link', { name: '任务列表' }).click({ button: 'right' });
            await tabs.locator('.tab-menu').getByRole('button', { name: '重新加载' }).click();
        } else {
            await tabs.getByRole('button', { name: '重新加载' }).click();
        }
        await expect(page.locator('#micro-container .tasks-list')).toBeVisible();
        await expect(page).toHaveURL(path);
    });
}

test('最近访问缓存写满时仍能切页，首页保留上次成功记录', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.goto('/tasks/list');
    await signIn(page);
    await expect(page.locator('#micro-container .tasks-list')).toBeVisible();
    await page.evaluate(() => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (this === sessionStorage && key === 'prism:recent-pages') {
                throw new DOMException('Quota exceeded', 'QuotaExceededError');
            }
            setItem.call(this, key, value);
        };
    });
    await navigateModule(page, '任务清单', '任务看板');
    await expect(page.locator('#micro-container').getByRole('heading', { name: '任务看板' })).toBeVisible();
    await page.getByRole('navigation', { name: '应用导航' }).getByRole('link', { name: '首页' }).click();
    const recent = page.getByRole('region', { name: '最近访问' });
    await expect(recent.getByRole('link', { name: /任务列表/ })).toBeVisible();
    await expect(recent.getByRole('link', { name: /任务看板/ })).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('任务深链、同应用缓存、跨应用卸载和只读账号隔离', async ({ page }) => {
    const outlet = page.locator('#micro-container');
    const search = outlet.getByRole('searchbox', { name: '搜索任务标题' });
    const add = outlet.getByRole('textbox', { name: '新建任务' });
    const title = 'Prism 浏览器回归任务';
    await page.goto('/tasks/list?source=e2e#tasks');
    await signIn(page);
    await expect(page).toHaveURL(/\/tasks\/list\?source=e2e#tasks$/);
    await add.fill(title);
    await add.press('Enter');
    await search.fill('PRISM');
    await expect(outlet.getByText(title, { exact: true })).toBeVisible();
    await navigateModule(page, '任务清单', '任务看板');
    await expect(outlet.getByRole('heading', { name: '任务看板' })).toBeVisible();
    await expect(outlet.getByText(title, { exact: true })).toBeVisible();
    await navigateModule(page, '任务清单', '任务列表');
    await expect(search).toHaveValue('PRISM');
    await page.getByRole('button', { name: '重新加载', exact: true }).click();
    await expect(search).toHaveValue('');
    await search.fill('Prism');
    await navigateModule(page, '工作台', '日程中心');
    await expect(outlet.getByRole('heading', { name: '日程中心' })).toBeVisible();
    await expect(search).toHaveCount(0);
    await outlet.getByRole('button', { name: /未设日期/ }).click();
    await expect(outlet.getByText(title, { exact: true })).toBeVisible();
    await navigateModule(page, '任务清单', '任务列表');
    await expect(search).toHaveValue('');
    await expect(outlet.getByText(title, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: '退出登录', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '退出登录' }).click();
    await expect(outlet).toBeEmpty();
    await signIn(page, true);
    await navigateModule(page, '任务清单', '任务列表');
    await expect(search).toBeVisible();
    await expect(add).toHaveCount(0);
    await expect(outlet.getByText(title, { exact: true })).toHaveCount(0);
    await page.goto('/tasks/board');
    await expect(page.getByRole('heading', { name: '无权访问此页面' })).toBeVisible();
    await expect(outlet).toBeEmpty();
});

test('同一详情视图按页面 ID 隔离草稿，同页深链和局部刷新不产生多余历史', async ({ page }) => {
    const deepLink = '/library/input?tag=one&tag=two#api';
    await page.goto(deepLink);
    await signIn(page);
    const outlet = page.locator('#micro-container');
    const input = outlet.locator('#input-demo').getByRole('searchbox', { name: '项目名称' });
    const textarea = outlet.locator('#textarea-count-demo').getByRole('textbox', { name: '摘要' });
    const nav = page.getByRole('navigation', { name: '应用导航' });
    const tabs = page.locator('.tabbar');
    const inputTab = tabs.getByRole('link', { name: '输入框', exact: true });
    await expect(input).toHaveValue('Prism');
    await expect(inputTab).toHaveAttribute('href', deepLink);
    await input.fill('输入框草稿');
    const length = await page.evaluate(() => history.length);

    await nav.getByRole('link', { name: '输入框', exact: true }).click();
    await expect(page).toHaveURL('/library/input');
    await expect(inputTab).toHaveAttribute('href', '/library/input');
    await expect(input).toHaveValue('输入框草稿');
    expect(await page.evaluate(() => history.length)).toBe(length + 1);

    await nav.locator('a[href="/library/textarea"]').click();
    await expect(textarea).toHaveValue('');
    await textarea.fill('文本域草稿');
    expect(await page.evaluate(() => history.length)).toBe(length + 2);
    await page.goBack();
    await expect(page).toHaveURL('/library/input');
    await expect(input).toHaveValue('输入框草稿');
    await page.goBack();
    await expect(page).toHaveURL(deepLink);
    await expect(input).toHaveValue('输入框草稿');
    await expect(inputTab).toHaveAttribute('href', deepLink);
    await tabs.getByRole('button', { name: '重新加载', exact: true }).click();
    await expect(input).toHaveValue('Prism');
    await expect(page).toHaveURL(deepLink);
    expect(await page.evaluate(() => history.length)).toBe(length + 2);

    await page.goForward();
    await expect(page).toHaveURL('/library/input');
    await expect(input).toHaveValue('Prism');
    await page.goForward();
    await expect(page).toHaveURL('/library/textarea');
    await expect(textarea).toHaveValue('文本域草稿');
});

test('工作台与分析按挂载取数，报表返回后保留周期，重挂载后重置', async ({ page }) => {
    await page.goto('/workbench/home');
    await signIn(page);
    const outlet = page.locator('#micro-container');
    await expect(outlet.getByRole('region', { name: '今日指标' })).toBeVisible();
    await navigateModule(page, '数据看板', '趋势分析');
    const period = outlet.getByRole('button', { name: '近 14 天' });
    await period.click();
    await expect(outlet.locator('.pa-point')).toHaveCount(14);
    await outlet.getByRole('link', { name: '查看经营报表' }).click();
    await expect(page).toHaveURL(/\/analytics\/reports$/);
    await expect(outlet.getByRole('heading', { name: '每日明细' })).toBeVisible();
    await page.goBack();
    await expect(period).toHaveAttribute('aria-pressed', 'true');
    await navigateModule(page, '工作台', '应用总览');
    await expect(outlet.getByRole('region', { name: '今日指标' })).toBeVisible();
    await navigateModule(page, '数据看板', '趋势分析');
    await expect(outlet.locator('.pa-point')).toHaveCount(7);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(outlet.locator('.pa-chart')).toHaveCSS('min-height', '176px');
    const menu = page.getByRole('button', { name: '打开导航' });
    await menu.click();
    await expect(page.getByRole('button', { name: '关闭导航' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(page.getByRole('navigation', { name: '应用导航' })).toBeHidden();
});

test('嵌入图库随宿主切换语言和主题，不丢失筛选', async ({ page }) => {
    await page.goto('/library/icons');
    await signIn(page);
    const outlet = page.locator('#micro-container');
    await expect(outlet.locator('.library-nav')).toHaveCount(0);
    await outlet.getByRole('searchbox').fill('ROLE permissions');
    await expect(outlet.locator('.icon-tile')).toHaveCount(1);
    await page.getByRole('button', { name: '切换到深色模式' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-prism-mode', 'dark');
    await page.getByRole('button', { name: '切换语言' }).click();
    await page.getByRole('menuitem', { name: 'English' }).click();
    await expect(outlet.getByRole('heading', { name: /Icons · 178/ })).toBeVisible();
    await expect(outlet.getByRole('searchbox')).toHaveValue('ROLE permissions');
    await expect(outlet.locator('.icon-tile')).toContainText('Role permissions');
});
