import { expect, test } from '@playwright/test';
import { checkVirtualGrid } from './grid-budget';

test('独立图库桌面导航、SVG 导出和窄屏选择器', async ({ page }) => {
    await page.goto('http://127.0.0.1:5374/controls');
    const nav = page.getByRole('navigation', { name: '组件导航' });
    const icons = nav.getByRole('link', { name: '图标库' });
    await expect(icons).toHaveCSS('display', 'flex');
    await expect(nav.locator('.library-picker')).toBeHidden();
    await icons.click();
    await expect(icons).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.icon-tile')).toHaveCount(178);
    await page.getByRole('searchbox').fill('角色权限');
    await page.getByRole('button', { name: /shield-user/ }).click();
    await expect(page.locator('.icon-example pre')).toContainText('shield-user');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: '下载 SVG' }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe('shield-user.svg');
    expect(await download.failure()).toBeNull();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(icons).toBeHidden();
    await expect(nav.locator('.library-picker')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await nav.getByRole('combobox').focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/controls$/);
    await expect(page.locator('.controls-library')).toBeVisible();
});

test('独立任务可切换看板，浏览器返回后复用原筛选', async ({ page }) => {
    await page.goto('http://127.0.0.1:5373/list');
    const search = page.getByRole('searchbox', { name: '搜索任务标题' });
    await search.fill('Review');
    await expect(page.locator('.tasks-list li')).toHaveCount(1);
    await page.getByRole('link', { name: '任务看板' }).click();
    await expect(page.getByRole('heading', { name: '任务看板' })).toBeVisible();
    await expect(page.locator('.task-column .task-item').first()).toHaveCSS('flex-direction', 'column');
    await expect(page.locator('.task-column .task-actions').first()).toHaveCSS('justify-content', 'space-between');
    await page.goBack();
    await expect(search).toHaveValue('Review');
    await expect(page.locator('.tasks-list li')).toHaveCount(1);
    const item = page.locator('.tasks-list .task-item');
    await expect(item).toHaveCSS('flex-direction', 'row');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(item).toHaveCSS('flex-direction', 'column');
    await page.getByRole('button', { name: '详细设置' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('form')).toHaveCSS('display', 'grid');
    const draft = dialog.getByRole('textbox', { name: '任务标题' });
    await draft.fill('未提交的草稿');
    await draft.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(search).toHaveValue('Review');
    const edit = item.getByRole('button', { name: '编辑任务', exact: true });
    const originalDate = await item.locator('time').getAttribute('datetime');
    expect(originalDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await edit.click();
    const date = dialog.getByPlaceholder('未设日期');
    await expect(date).toHaveValue(originalDate!);
    await date.hover();
    await dialog.locator('.ant-picker-clear').click();
    await expect(date).toHaveValue('');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(item.getByText('未设日期')).toBeVisible();
    await edit.click();
    await expect(date).toHaveValue('');
});

test('首次打开编辑器才请求日期控件，分包失败保留草稿并允许取消', async ({ page }) => {
    let requested = false;
    await page.route(/\/deps\/ant-design-vue_es_date-picker\.js(?:\?|$)/, (route) => {
        requested = true;
        return route.abort();
    });
    await page.goto('http://127.0.0.1:5373/list');
    const quick = page.getByRole('textbox', { name: '新建任务' });
    await quick.fill('未提交的任务');
    expect(requested).toBe(false);
    await page.getByRole('button', { name: '详细设置' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('alert')).toContainText('加载失败，请刷新页面重试');
    await expect(dialog.getByRole('textbox', { name: '任务标题' })).toHaveValue('未提交的任务');
    await dialog.getByRole('button', { name: '取消' }).click();
    await expect(dialog).toBeHidden();
    await expect(quick).toHaveValue('未提交的任务');
});

test('独立页首次打开外观设置可切换字号，关闭后重新打开保留偏好', async ({ page }) => {
    await page.goto('http://127.0.0.1:5372/overview');
    const appearance = page.getByRole('button', { name: '外观设置' });
    const sizes = page.getByRole('combobox', { name: '字体大小' });
    await expect(page.locator('.pa-chart')).toBeVisible();
    await appearance.click();
    await sizes.focus();
    await sizes.press('ArrowDown');
    await expect(sizes).toHaveAttribute('aria-expanded', 'true');
    await sizes.press('Enter');
    await expect(page.locator('.ant-select-selection-item')).toContainText('16 px');
    await appearance.click();
    await expect(sizes).toBeHidden();
    await appearance.click();
    await expect(page.locator('.ant-select-selection-item')).toContainText('16 px');
});

test('英文大字号下标签与源码按钮图文对齐，窄屏数字单位不覆盖清空按钮', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('prism:locale', 'en');
        localStorage.setItem('prism:font-size', '18');
    });
    await page.setViewportSize({ width: 320, height: 568 });
    const library = 'http://127.0.0.1:5374';
    await page.goto(`${library}/tag`);
    const demo = page.locator('#tag-status-demo');
    await expect(demo.getByRole('status').filter({ hasText: 'Draft' })).toBeVisible();
    for (const control of [demo.locator('.ant-tag'), demo.getByRole('button', { name: 'View source' })]) {
        const aligned = await control.evaluate((element) => {
            const box = element.getBoundingClientRect();
            const icon = element.querySelector('.m-icon')!.getBoundingClientRect();
            const text = document.createRange();
            const labels = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
                acceptNode: (node) =>
                    node.textContent?.trim() && !node.parentElement?.closest('svg')
                        ? NodeFilter.FILTER_ACCEPT
                        : NodeFilter.FILTER_SKIP,
            });
            text.selectNodeContents(labels.nextNode()!);
            const label = text.getBoundingClientRect();
            return (
                icon.right < label.left &&
                Math.abs(icon.top + icon.height / 2 - label.top - label.height / 2) < 3 &&
                label.bottom <= box.bottom + 1
            );
        });
        expect(aligned).toBe(true);
    }
    await page.goto(`${library}/number-input`);
    const hours = page.locator('#number-input-demo');
    const unit = hours.locator('.ant-input-number-group-addon');
    await expect(unit).toHaveText('hours');
    const clear = hours.getByRole('button', { name: 'Clear number' });
    const bounds = (await unit.boundingBox())!;
    const button = (await clear.boundingBox())!;
    expect(bounds.x + bounds.width <= button.x || bounds.y + bounds.height <= button.y).toBe(true);
    await clear.click();
    await expect(hours.locator('output')).toContainText('null');
    await page.goto(`${library}/pagination`);
    await expect(page.locator('#pagination-request-demo .ant-pagination-next')).toBeVisible();
    for (const pages of await page.locator('.example-preview .ant-pagination').all()) {
        const previous = (await pages.locator('.ant-pagination-prev').boundingBox())!;
        const next = (await pages.locator('.ant-pagination-next').boundingBox())!;
        expect(Math.abs(previous.y - next.y)).toBeLessThan(2);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('窄屏与横屏日期区间显示完整日期，双月选择与底部快捷按钮均可达', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('prism:locale', 'en');
        localStorage.setItem('prism:font-size', '18');
    });
    const week = page.locator('#date-picker-week-demo');
    const inputs = week.locator('input');
    for (const viewport of [
        { width: 320, height: 568 },
        { width: 667, height: 375 },
    ]) {
        await page.setViewportSize(viewport);
        await page.goto('http://127.0.0.1:5374/date-picker');
        await expect(inputs).toHaveCount(2);
        await page.evaluate(() => document.fonts.ready);
        await week.locator('.ant-picker').evaluate((picker) => picker.scrollIntoView({ block: 'center' }));
        await inputs.first().click();
        const popup = page.locator('.ant-picker-dropdown-range:visible');
        const cancel = popup.getByRole('button', { name: 'Cancel' });
        await expect(cancel).toBeInViewport({ ratio: 1 });
        const panels = popup.locator('.ant-picker-date-panel');
        await expect(panels).toHaveCount(2);
        const dates = panels.locator('.ant-picker-cell-in-view');
        await dates.first().click();
        await dates.last().click();
        await expect(popup).toBeHidden();
        for (const input of await inputs.all()) {
            await expect(input).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
            expect(await input.evaluate((field) => field.scrollWidth - field.clientWidth)).toBeLessThanOrEqual(1);
        }
        await inputs.last().click();
        await cancel.click();
        await expect(popup).toBeHidden();
    }
});

test('关联日期允许闰日同日往返，周报取消不提交半个区间且支持清空', async ({ page }) => {
    await page.clock.setSystemTime(new Date(2028, 1, 28, 12));
    await page.goto('http://127.0.0.1:5374/date-picker');
    const linked = page.locator('#date-picker-linked-demo');
    const start = linked.getByPlaceholder('出发日期');
    const end = linked.getByPlaceholder('返程日期');
    const panel = page.locator('.ant-picker-dropdown:visible');
    const leapDay = panel.locator('.ant-picker-cell-in-view[title="2028-02-29"] .ant-picker-cell-inner');
    await expect(end).toBeDisabled();
    await start.click();
    await leapDay.click();
    await expect(panel).toBeHidden();
    await end.click();
    await expect(panel.locator('[title="2028-02-28"]')).toHaveClass(/ant-picker-cell-disabled/);
    await leapDay.click();
    await expect(linked.locator('output')).toHaveText('2028-02-29 → 2028-02-29');
    await expect(panel).toBeHidden();
    await start.click();
    await panel.locator('[title="2028-03-01"] .ant-picker-cell-inner').click();
    await expect(end).toHaveValue('');
    await expect(linked.locator('output')).toHaveCount(0);
    await expect(panel).toBeHidden();

    const week = page.locator('#date-picker-week-demo');
    const weekStart = week.getByPlaceholder('开始日期');
    const weekEnd = week.getByPlaceholder('结束日期');
    await weekStart.click();
    await leapDay.click();
    await panel.getByRole('button', { name: '从起点算 7 天' }).click();
    await expect(week.locator('output')).toHaveText('2028-02-29 – 2028-03-06');
    await expect(panel).toBeHidden();
    await weekStart.click();
    const earlier = panel.locator('.ant-picker-cell-in-view[title="2028-02-28"] .ant-picker-cell-inner');
    await earlier.click();
    await expect(week.locator('output')).toHaveText('2028-02-29 – 2028-03-06');
    await panel.getByRole('button', { name: /取\s*消/, exact: true }).click();
    await expect(weekStart).toHaveValue('2028-02-29');
    await expect(weekEnd).toHaveValue('2028-03-06');

    await expect(panel).toBeHidden();
    await weekStart.click();
    await earlier.click();
    await panel.locator('.ant-picker-cell-in-view[title="2028-03-05"] .ant-picker-cell-inner').click();
    await expect(week.locator('output')).toHaveText('2028-02-28 – 2028-03-05');
    await expect(panel).toBeHidden();
    await week.locator('.ant-picker').hover();
    await week.locator('.ant-picker-clear').click();
    await expect(weekStart).toHaveValue('');
    await expect(weekEnd).toHaveValue('');
    await expect(week.locator('output')).toHaveCount(0);
});

test('组件详情按需加载表格示例，查询和虚拟定位均生效', async ({ page }) => {
    await page.goto('http://127.0.0.1:5374/data-grid');
    const orders = page.locator('#data-grid-demo');
    await orders.getByRole('searchbox').fill('  so-260875  ');
    await expect(orders.locator('tbody tr')).toHaveCount(1);
    await expect(orders.locator('tbody')).toContainText('SO-260875');
    const devices = page.locator('#data-grid-virtual-demo');
    await checkVirtualGrid(devices);
    await page.setViewportSize({ width: 667, height: 375 });
    const fullscreen = devices.getByRole('button', { name: /全屏预览/ });
    await fullscreen.click();
    const preview = page.getByRole('dialog');
    await expect(preview.locator('.is-virtual tr[data-index]').last()).toContainText('SN-810000');
    await expect(preview.locator('output')).toContainText('已选设备： 1');
    await preview.getByRole('spinbutton').fill('25001');
    await preview.getByRole('button', { name: '定位' }).click();
    await expect(preview.locator('tr[data-index]:focus')).toContainText('SN-835000');
    const close = preview.getByRole('button', { name: 'Close', exact: true });
    await expect(close).toBeInViewport({ ratio: 1 });
    await close.click();
    await expect(fullscreen).toBeFocused();
    await expect(devices.locator('tr[data-index="24999"]')).toContainText('SN-835000');
});
