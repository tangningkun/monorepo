import { expect, test, type Locator, type Page } from '@playwright/test';

const library = 'http://127.0.0.1:5374';
const templates = [
    ['crud', '增删改查', 'CRUD workspace'],
    ['query', '高级查询', 'Advanced search'],
    ['tree-grid', '左树右表', 'Tree and table'],
    ['master-detail', '主从表', 'Master and detail'],
    ['wizard', '分步表单', 'Form wizard'],
    ['history', '详情与记录', 'Details and history'],
    ['permissions', '权限树', 'Permission tree'],
    ['dashboard', '仪表盘', 'Dashboard'],
] as const;
type Template = (typeof templates)[number][0];

/** 登录宿主本地演示账号，受限身份只用于验证深链被拒。 */
async function signIn(page: Page, english = false, reader = false) {
    await page.getByRole('button', { name: english ? 'Fill in' : '一键填入' }).click();
    if (reader) {
        await page.getByLabel('用户名', { exact: true }).fill('reader');
    }
    await page
        .locator('form')
        .getByRole('button', { name: english ? 'Sign in' : '登录', exact: true })
        .click();
    await expect(page.getByRole('button', { name: english ? 'Search pages' : '搜索页面' })).toBeVisible();
}

/** 按 Ant 的键盘交互打开选择器，随后选中实际可见的选项。 */
async function choose(page: Page, control: Locator, label: string) {
    await expect(control).toBeVisible();
    await control.press('ArrowDown');
    await page.locator('.ant-select-item-option:visible').getByText(label, { exact: true }).click();
}

/** 使用固定测试时钟对应月份的日单元，包含初始日和结束日。 */
async function chooseDates(page: Page, start: Locator, from: string, to: string) {
    await start.click();
    const cells = page.locator('.ant-picker-dropdown:visible');
    await cells.locator(`[title="${from}"] .ant-picker-cell-inner`).click();
    await cells.locator(`[title="${to}"] .ant-picker-cell-inner`).click();
}

/** 按公开深链打开单个模板并把定位限制在该页面。 */
async function open(page: Page, id: Template) {
    await page.goto(`${library}/template-${id}`);
    return page.locator(`#template-${id}`);
}

/** Ant 分页项显示数字；仅通过点击翻页，不改内部状态。 */
const pageNumber = (template: Locator, index: number) => template.locator(`.ant-pagination-item-${index}`);

/** 从实际目录搜索另一种语言的标题，再用键盘打开唯一结果。 */
async function openFromSearch(page: Page, host: boolean, english: boolean, keyword: string) {
    if (host) {
        const name = english ? 'Search pages' : '搜索页面';
        await page.getByRole('button', { name }).press('Enter');
        const search = page.getByRole('combobox', { name });
        await search.fill(keyword);
        await expect(page.getByRole('listbox', { name }).getByRole('option')).toHaveCount(1);
        await search.press('Enter');
        await expect(search).toBeHidden();
        return;
    }
    const nav = page.getByRole('navigation', { name: english ? 'Library navigation' : '组件导航' });
    if (english) {
        const picker = nav.getByRole('combobox');
        await picker.fill(keyword);
        await expect(page.locator('.ant-select-item-option:visible')).toHaveCount(1);
        await picker.press('Enter');
    } else {
        const search = nav.getByRole('textbox', { name: '搜索组件' });
        await search.fill(keyword);
        await expect(nav.getByRole('link')).toHaveCount(1);
        await search.press('Enter');
    }
}

/** 在真实账户菜单中读取当前身份，关闭菜单后不影响样本操作。 */
async function accountIdentity(page: Page, english: boolean) {
    const menu = page.getByRole('button', { name: english ? 'User menu' : '用户菜单' });
    await menu.press('Enter');
    const identity = page.locator('.account-menu-panel .identity');
    await expect(identity).toContainText(english ? 'System administrator' : '系统管理员');
    const value = await identity.innerText();
    await menu.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    return value;
}

/** 检查全局和模板没有横向越界，宽表仅在可聚焦的数据区内滚动。 */
async function checkLayout(page: Page, template: Locator, expectWideTable: boolean) {
    expect(await page.locator('html').evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    expect(await template.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    if (expectWideTable) {
        const grid = template.getByRole('region', { name: 'Data grid', exact: true });
        expect(await grid.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0);
        await grid.press('ArrowRight');
        await expect(grid).toBeFocused();
        await expect.poll(() => grid.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
    }
}

/** 每页实际执行一个可见流程，深链矩阵不只检查标题。 */
async function checkMainFlow(page: Page, template: Locator, id: Template, english: boolean, host: boolean) {
    switch (id) {
        case 'crud': {
            const title = english ? 'New product' : '新建商品';
            const add = template.getByRole('button', { name: title });
            await add.press('Enter');
            const editor = page.getByRole('dialog', { name: title });
            const name = editor.getByRole('textbox', { name: english ? 'Product name' : '商品名称' });
            await expect(name).toBeFocused();
            await name.fill('Matrix product');
            await editor.getByRole('spinbutton', { name: english ? 'Price (CNY)' : '单价（元）' }).fill('0');
            await editor.getByRole('button', { name: english ? 'Save' : /保\s*存/ }).click();
            await expect(template.getByRole('cell', { name: 'Matrix product' })).toBeVisible();
            await expect(editor).toBeHidden();
            await expect(add).toBeFocused();
            break;
        }
        case 'query': {
            await expect(template.getByRole('cell', { name: 'PO-101', exact: true })).toBeVisible();
            const keyword = template.getByRole('textbox', { name: english ? 'Order keyword' : '订单关键词' });
            await keyword.fill('PO-116');
            await expect(keyword).toHaveValue('PO-116');
            await keyword.press('Enter');
            await expect(template.getByRole('cell', { name: 'PO-116', exact: true })).toBeVisible();
            await expect(template.locator('tbody tr')).toHaveCount(1);
            break;
        }
        case 'tree-grid': {
            if (english) {
                await template.getByRole('button', { name: 'Choose zone' }).press('Enter');
            }
            await template
                .getByRole('searchbox', { name: english ? 'Find a zone' : '查找分区' })
                .fill(english ? 'Returns' : '退货区');
            const focusTarget = template.locator('.ant-tree').getByRole('textbox', { name: 'for screen reader' });
            await focusTarget.press('ArrowDown');
            await focusTarget.press('Enter');
            const path = template.getByRole('heading', { name: english ? 'South depot / Returns' : '南区仓 / 退货区' });
            await expect(path).toBeVisible();
            if (english) {
                await expect(path).toBeFocused();
                await expect(template.getByRole('button', { name: 'Choose zone' })).toHaveAttribute(
                    'aria-expanded',
                    'false',
                );
            }
            await expect(template.getByRole('cell', { name: 'S2-1', exact: true })).toBeVisible();
            break;
        }
        case 'master-detail':
            await template
                .getByRole('button', { name: english ? 'Toggle details for SO-202' : '切换详情 SO-202' })
                .press('Enter');
            await expect(
                template.getByRole('region', { name: english ? 'Order detail SO-202' : '订单明细 SO-202' }),
            ).toContainText('BE-01 · 8');
            break;
        case 'wizard': {
            const next = template.getByRole('button', { name: english ? 'Continue' : '下一步' });
            await next.press('Enter');
            const name = template.getByRole('textbox', { name: english ? 'Delivery name' : '交付名称' });
            await expect(name).toBeFocused();
            await name.fill('Matrix delivery');
            await template.getByRole('spinbutton', { name: english ? 'Delivery quantity' : '交付数量' }).fill('3');
            await next.click();
            await choose(
                page,
                template.getByRole('combobox', { name: english ? 'Delivery method' : '交付方式' }),
                english ? 'Pickup' : '自提',
            );
            await next.press('Enter');
            await template.getByRole('button', { name: english ? 'Submit delivery' : '提交交付单' }).press('Enter');
            await expect(template.getByRole('alert')).toHaveText(english ? '1 delivery saved' : '已保存 1 份交付单');
            break;
        }
        case 'history':
            await choose(
                page,
                template.getByRole('combobox', { name: english ? 'Choose record' : '选择记录' }),
                'H-102 · Beacon',
            );
            await expect(template.getByRole('heading', { name: 'H-102 · Beacon' })).toBeVisible();
            await expect(
                template.getByRole('region', { name: english ? 'Change history' : '变更记录' }).locator('time'),
            ).toHaveText('2026-12-02 10:30');
            break;
        case 'permissions': {
            const identity = host ? await accountIdentity(page, english) : undefined;
            const links = page.locator('#app-sidebar a');
            const menu = host ? await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href'))) : [];
            if (host) {
                expect(menu).toContain('/library/template-dashboard');
            }
            await choose(
                page,
                template.getByRole('combobox', { name: english ? 'Sample role' : '样本角色' }),
                english ? 'Sample auditor' : '样本审核员',
            );
            const view = english ? 'View' : '查看';
            await template.getByRole('searchbox', { name: english ? 'Find a permission' : '检索权限' }).fill(view);
            await template
                .locator('.ant-tree-treenode')
                .filter({ has: page.getByText(view, { exact: true }) })
                .first()
                .locator('.ant-tree-checkbox')
                .click();
            await template
                .getByRole('button', { name: english ? 'Save sample permissions' : '保存样本权限' })
                .press('Enter');
            await expect(template.getByRole('alert')).toHaveText(
                english ? 'Sample permissions saved' : '样本权限已保存',
            );
            if (host) {
                expect(await accountIdentity(page, english)).toBe(identity);
                expect(await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))).toEqual(
                    menu,
                );
            }
            break;
        }
        case 'dashboard': {
            await template.getByRole('button', { name: english ? 'Last 1 day' : '近 1 天' }).press('Enter');
            await expect(
                template.getByRole('region', { name: english ? 'Visits' : '访问量', exact: true }),
            ).toContainText('90');
            const day = template.getByRole('row').filter({ hasText: '2026-12-04' });
            await expect(day.getByRole('cell', { name: '90', exact: true })).toBeVisible();
            await expect(template.getByRole('row').filter({ hasText: '2026-12-03' })).toHaveCount(0);
            break;
        }
    }
}

test('增删改查：校验和保存失败保留草稿，删除可取消，空表可重建', async ({ page }) => {
    const template = await open(page, 'crud');
    const add = template.getByRole('button', { name: '新建商品' });
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await add.press('Enter');
    const editor = page.getByRole('dialog', { name: '新建商品' });
    const name = editor.getByRole('textbox', { name: '商品名称' });
    const price = editor.getByRole('spinbutton', { name: '单价（元）' });
    const save = editor.getByRole('button', { name: /保\s*存/ });
    await expect(name).toBeFocused();
    await name.fill('Echo');
    await save.click();
    await expect(price).toBeFocused();
    await expect(name).toHaveValue('Echo');
    await expect(template.getByRole('switch', { name: '下次操作失败' })).toBeChecked();
    await price.fill('0');
    await save.click();
    await expect(editor.getByRole('alert')).toHaveText('保存失败，请重试');
    await expect(name).toHaveValue('Echo');
    await expect(price).toHaveValue('0');
    await save.dblclick();
    await expect(editor).toBeHidden();
    await expect(add).toBeFocused();
    const row = template.getByRole('row').filter({ hasText: 'Echo' });
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell', { name: '0', exact: true })).toBeVisible();

    await row.getByRole('button', { name: /编\s*辑/ }).click();
    const edit = page.getByRole('dialog', { name: '编辑商品' });
    await edit.getByRole('textbox', { name: '商品名称' }).fill('Echo revised');
    await edit.getByRole('button', { name: /保\s*存/ }).click();
    await expect(row).toContainText('Echo revised');
    const readonly = template.getByRole('switch', { name: '只读模式' });
    await readonly.click();
    await expect(add).toBeDisabled();
    await expect(row.getByRole('button', { name: /编\s*辑/ })).toBeDisabled();
    await expect(row.getByRole('button', { name: /删\s*除/ })).toBeDisabled();
    await row.getByRole('button', { name: /查\s*看/ }).click();
    const view = page.getByRole('dialog', { name: '查看商品' });
    await expect(view.getByRole('textbox', { name: '商品名称' })).toHaveAttribute('readonly', '');
    await expect(view.getByRole('button', { name: /保\s*存/ })).toHaveCount(0);
    await view
        .getByRole('button', { name: /关\s*闭/ })
        .last()
        .click();
    await template.getByRole('button', { name: '还原样本' }).click();
    await expect(readonly).not.toBeChecked();

    await pageNumber(template, 2).click();
    const remove = template.getByRole('button', { name: /删\s*除/ });
    const confirm = page.getByRole('dialog', { name: '确认删除商品' });
    await remove.click();
    await expect(confirm).toContainText('Delta');
    await confirm.getByRole('button', { name: /取\s*消/ }).press('Enter');
    await expect(remove).toBeFocused();
    await expect(template.getByRole('cell', { name: 'Delta' })).toBeVisible();
    await remove.click();
    await confirm.getByRole('button', { name: '确认删除' }).click();
    await expect(pageNumber(template, 2)).toHaveCount(0);
    await expect(pageNumber(template, 1)).toHaveClass(/ant-pagination-item-active/);
    for (const product of ['Atlas', 'Beacon', 'Cedar']) {
        await template
            .getByRole('row')
            .filter({ hasText: product })
            .getByRole('button', { name: /删\s*除/ })
            .click();
        await confirm.getByRole('button', { name: '确认删除' }).click();
    }
    await expect(template.getByText('暂无数据')).toBeVisible();
    await add.click();
    await name.fill('Rebuilt');
    await price.fill('10');
    await save.click();
    await expect(template.getByRole('cell', { name: 'Rebuilt' })).toBeVisible();
    await template.getByRole('button', { name: '还原样本' }).click();
    await expect(template.getByRole('cell', { name: 'Atlas' })).toBeVisible();
    await expect(template.getByRole('cell', { name: 'Rebuilt' })).toHaveCount(0);
});

test('高级查询：区分草稿、零金额和否，跨页失败重试使用原请求', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 10));
    const template = await open(page, 'query');
    const body = template.locator('tbody');
    const reads = template.getByText(/请求次数 ·/);
    const keyword = template.getByRole('textbox', { name: '订单关键词' });
    const search = template.getByRole('button', { name: /^查\s*询$/ });
    await expect(body).toContainText('PO-101');
    await template.getByRole('checkbox', { name: '选择行 PO-101' }).check();
    await keyword.fill('Beacon');
    await expect(reads).toHaveText('请求次数 · 1');
    await pageNumber(template, 2).click();
    await expect(body).toContainText('PO-105');
    await expect(template.getByText('已选订单 · PO-101')).toBeVisible();

    await keyword.fill('Atlas');
    await template.getByRole('button', { name: '展开条件' }).click();
    await chooseDates(page, template.locator('.ant-picker-range input').first(), '2026-12-01', '2026-12-15');
    const min = template.getByRole('spinbutton', { name: '最低金额' });
    await min.fill('0');
    await choose(page, template.getByRole('combobox', { name: '支付状态' }), '未支付');
    await template.getByRole('button', { name: '收起条件' }).click();
    await expect(min).toBeHidden();
    await search.press('Enter');
    await expect(body).toContainText('PO-101');
    await expect(body).not.toContainText('PO-107');
    await expect(body).not.toContainText('已支付');
    await expect(template.getByText('已选订单 · —')).toBeVisible();
    await template.getByRole('button', { name: '展开条件' }).click();
    await expect(min).toHaveValue('0');
    const amount = template.getByRole('columnheader', { name: /金额/ });
    await amount.getByRole('button', { name: /金额/ }).click();
    await expect(amount).toHaveAttribute('aria-sort', 'ascending');
    await expect(body).toContainText('PO-101');
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await pageNumber(template, 2).click();
    await expect(template.getByRole('alert')).toHaveText('读取数据失败');
    await expect(reads).toHaveText('请求次数 · 5');
    await template.getByRole('button', { name: /^重\s*试$/ }).press('Enter');
    await expect(body).toContainText('PO-111');
    await expect(body).toContainText('PO-115');
    await expect(body).not.toContainText('PO-110');
    await expect(pageNumber(template, 2)).toHaveClass(/ant-pagination-item-active/);
    await template.getByRole('button', { name: /^重\s*置$/ }).click();
    await expect(body).toContainText('PO-117');
    await expect(reads).toHaveText('请求次数 · 7');
    await expect(pageNumber(template, 1)).toHaveClass(/ant-pagination-item-active/);
    await keyword.fill('not-in-sample');
    await search.click();
    await expect(template.getByText('没有匹配的数据')).toBeVisible();
    await template.getByRole('button', { name: '清空筛选' }).click();
    await expect(keyword).toHaveValue('');
    await expect(body).toContainText('PO-117');
});

test('左树右表：同名分支不串行，搜索保留路径，换源清除翻页、勾选与详情', async ({ page }) => {
    const template = await open(page, 'tree-grid');
    const zones = template.getByRole('complementary', { name: '库存分区' });
    const packing = zones.getByText('包装区', { exact: true });
    await packing.first().click();
    await expect(template.getByRole('heading', { name: '东区仓 / 包装区' })).toBeVisible();
    await packing.last().click();
    const path = template.getByRole('heading', { name: '南区仓 / 包装区' });
    await expect(path).toBeVisible();
    const body = template.locator('tbody');
    await expect(body).toContainText('S1-1');
    await expect(template.getByText('已忽略的旧响应 · east/packing')).toBeVisible();
    await expect(body).not.toContainText('E1-1');
    const search = zones.getByRole('searchbox');
    await search.fill('东区');
    await expect(path).toBeVisible();
    await expect(body).toContainText('S1-1');
    await search.fill('Packing');
    await pageNumber(template, 2).click();
    await expect(body).toContainText('S1-4');
    await template.getByRole('checkbox', { name: '选择行 S1-4' }).check();
    await template.getByRole('button', { name: '切换详情 S1-4' }).click();
    await expect(template.locator('.grid-detail')).toContainText('Delta');
    await packing.first().click();
    await expect(body).toContainText('E1-1');
    await expect(template.locator('.grid-detail')).toHaveCount(0);
    await expect(template.getByRole('button', { name: /取消选择/ })).toHaveCount(0);
    await expect(pageNumber(template, 1)).toHaveClass(/ant-pagination-item-active/);
    await page.setViewportSize({ width: 390, height: 844 });
    const toggle = template.getByRole('button', { name: '选择分区' });
    await toggle.press('Enter');
    await packing.last().click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(path).toBeFocused();
    await expect(body).toContainText('S1-1');
});

test('主从表：逆序返回、逐行失败重试和切页取消相互独立', async ({ page }) => {
    const template = await open(page, 'master-detail');
    const first = template.getByRole('button', { name: '切换详情 SO-201' });
    const second = template.getByRole('button', { name: '切换详情 SO-202' });
    const firstDetail = template.getByRole('region', { name: '订单明细 SO-201' });
    const secondDetail = template.getByRole('region', { name: '订单明细 SO-202' });
    const reads = template.getByText(/明细请求 ·/);
    await first.click();
    await second.click();
    await expect(secondDetail).toContainText('BE-01 · 8');
    await expect(firstDetail.getByRole('status')).toHaveText('正在读取明细');
    await expect(firstDetail).toContainText('AT-02 · 5');
    await expect(reads).toHaveText('明细请求 · 2');
    await first.click();
    await first.click();
    await expect(firstDetail).toContainText('AT-01');
    await expect(reads).toHaveText('明细请求 · 2');
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await template.getByRole('button', { name: '切换详情 SO-203' }).click();
    const third = template.getByRole('region', { name: '订单明细 SO-203' });
    await expect(third.getByRole('alert')).toContainText('明细读取失败');
    await expect(secondDetail).toContainText('BE-01');
    await third.getByRole('button', { name: '重试明细' }).click();
    await expect(third).toContainText('这张订单没有明细');
    await expect(third).toContainText('SO-203 · Cedar');

    await template.getByRole('button', { name: '还原样本' }).click();
    await first.click();
    await expect(firstDetail).toContainText('正在读取明细');
    await first.click();
    await expect(firstDetail).toHaveCount(0);
    await first.click();
    await pageNumber(template, 2).click();
    await template.getByRole('button', { name: '切换详情 SO-204' }).click();
    await expect(template.getByRole('region', { name: '订单明细 SO-204' })).toContainText('DE-01');
    await expect(template.locator('.grid-detail')).toHaveCount(1);
    await expect(template.getByRole('table')).not.toHaveAttribute('aria-rowcount', /.+/);
    await pageNumber(template, 1).click();
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await first.click();
    await expect(firstDetail.getByRole('status')).toHaveText('正在读取明细');
    await expect(reads).toHaveText('明细请求 · 4');
    await expect(firstDetail).toContainText('AT-01');
});

test('分步表单：复查已卸载步骤，保留草稿且隐藏字段不进入交付单', async ({ page }) => {
    const template = await open(page, 'wizard');
    const name = template.getByRole('textbox', { name: '交付名称' });
    const quantity = template.getByRole('spinbutton', { name: '交付数量' });
    const next = template.getByRole('button', { name: '下一步' });
    const back = template.getByRole('button', { name: '上一步' });
    const address = template.getByRole('textbox', { name: '交付地址' });
    const submit = template.getByRole('button', { name: '提交交付单' });
    await next.press('Enter');
    await expect(name).toBeFocused();
    await name.fill('Atlas delivery');
    await quantity.fill('21');
    await next.click();
    await expect(template.getByRole('heading', { name: '交付设置' })).toBeFocused();
    await next.click();
    await expect(address).toBeFocused();
    await address.fill('Old shipping address');
    await back.click();
    await expect(name).toHaveValue('Atlas delivery');
    await expect(quantity).toHaveValue('21');
    await next.click();
    await expect(address).toHaveValue('Old shipping address');
    await next.click();
    await submit.click();
    await expect(quantity).toBeFocused();
    await expect(template.getByText('配送最多 20 件，请调整数量或改为自提')).toBeVisible();
    await next.click();
    await choose(page, template.getByRole('combobox', { name: '交付方式' }), '自提');
    await expect(address).toHaveCount(0);
    await next.click();
    await expect(template.getByText('Old shipping address')).toHaveCount(0);
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await submit.click();
    await expect(template.getByRole('alert')).toHaveText('保存失败，草稿已保留，可重试');
    await expect(template.getByText('Atlas delivery')).toBeVisible();
    await submit.dblclick();
    await expect(template.getByRole('alert')).toHaveText('已保存 1 份交付单');
    await expect(template.getByText('Old shipping address')).toHaveCount(0);
    await expect(submit).toHaveCount(0);
});

test('详情与记录：保留零、否和缺失，过滤可恢复，历史独立重试', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 10));
    const template = await open(page, 'history');
    const record = template.getByRole('combobox', { name: '选择记录' });
    const history = template.getByRole('region', { name: '变更记录' });
    await expect(template.getByText('0', { exact: true })).toBeVisible();
    await expect(template.getByText('否', { exact: true })).toBeVisible();
    await expect(template.getByText('未填写', { exact: true })).toBeVisible();
    await expect(history.locator('time')).toHaveText(['2026-12-03 15:45', '2026-12-01 09:15']);
    await choose(page, history.getByRole('combobox', { name: '操作类型' }), '新建');
    await expect(history.locator('time')).toHaveText(['2026-12-01 09:15']);
    await chooseDates(page, history.getByPlaceholder('起始日期'), '2026-12-02', '2026-12-03');
    await expect(history.getByText('没有匹配的历史')).toBeVisible();
    await history.getByRole('button', { name: '清除过滤' }).click();
    await expect(history.locator('time')).toHaveCount(2);
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await choose(page, record, 'H-102 · Beacon');
    await expect(history.getByRole('alert')).toContainText('历史读取失败');
    await expect(template.getByRole('heading', { name: 'H-102 · Beacon' })).toBeVisible();
    await history.getByRole('button', { name: '重试历史' }).press('Enter');
    await expect(history).toContainText('Leo');
    await choose(page, record, 'H-101 · Atlas');
    await expect(history.getByRole('status')).toHaveText('正在读取历史');
    await choose(page, record, 'H-103 · Cedar');
    await expect(history.getByText('此记录没有历史')).toBeVisible();
    await expect(template.getByRole('heading', { name: 'H-103 · Cedar' })).toBeVisible();
    await expect(history.locator('time')).toHaveCount(0);
    await choose(page, record, 'H-102 · Beacon');
    await expect(history.locator('time')).toHaveText(['2026-12-02 10:30']);
    await expect(history).not.toContainText(/Maya|Sam/);
});

test('权限树：差异按路径，半选父项、隐藏、禁用和未加载权限不误改', async ({ page }) => {
    const template = await open(page, 'permissions');
    const role = template.getByRole('combobox', { name: '样本角色' });
    const preview = template.getByRole('region', { name: '差异预览' });
    const save = preview.getByRole('button', { name: '保存样本权限' });
    const cancel = preview.getByRole('button', { name: '取消更改' });
    const search = template.getByRole('searchbox', { name: '检索权限' });
    const view = template.locator('.ant-tree-treenode').filter({ has: page.getByText('查看', { exact: true }) });
    await expect(template.locator('.ant-tree-checkbox-indeterminate')).toHaveCount(2);
    await expect(template.locator('.ant-tree-checkbox-disabled.ant-tree-checkbox-checked')).toHaveCount(1);
    await preview.getByText('已保存权限 · 4').click();
    await expect(preview.getByText('归档仓 / 导出')).toBeVisible();
    await expect(template.getByText('导出', { exact: true })).toHaveCount(0);
    await search.fill('查看');
    await expect(view).toHaveCount(2);
    await expect(template.locator('.ant-tree-checkbox-indeterminate')).toHaveCount(2);
    await expect(template.locator('.ant-tree-checkbox-indeterminate.ant-tree-checkbox-disabled')).toHaveCount(2);
    await view.last().locator('.ant-tree-checkbox').click();
    await expect(preview.getByText('新增权限 · 1')).toBeVisible();
    await expect(preview.getByText('南区仓 / 查看')).toBeVisible();
    await expect(preview.getByText('移除权限 · 0')).toBeVisible();
    await cancel.click();
    await expect(save).toBeDisabled();
    await view.first().locator('.ant-tree-checkbox').click();
    await expect(preview.getByText('移除权限 · 1')).toBeVisible();
    await view.last().locator('.ant-tree-checkbox').click();
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await save.click();
    await expect(preview.getByRole('alert')).toHaveText('保存失败，权限差异已保留');
    await expect(preview.getByText('新增权限 · 1')).toBeVisible();
    await expect(preview.getByText('移除权限 · 1')).toBeVisible();
    await choose(page, role, '样本审核员');
    await expect(preview.getByText('已保存权限 · 1')).toBeVisible();
    await expect(save).toBeDisabled();
    await choose(page, role, '样本操作员');
    await save.click();
    await expect(preview.getByRole('alert')).toHaveText('样本权限已保存');
    await expect(preview.getByText('已保存权限 · 4')).toBeVisible();
    await expect(preview.getByText('新增权限 · 0')).toBeVisible();
    await expect(preview.getByText('移除权限 · 0')).toBeVisible();
    await expect(preview.getByText('南区仓 / 编辑')).toBeVisible();
    await expect(preview.getByText('东区仓 / 查看')).toHaveCount(0);
    await search.fill('');
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    const archive = template.locator('.ant-tree-treenode').filter({ hasText: '归档仓' });
    await archive.locator('.ant-tree-switcher').click();
    await expect(template.getByRole('alert').filter({ hasText: '归档权限读取失败' })).toBeVisible();
    await template.getByRole('button', { name: /^重\s*试$/ }).press('Enter');
    await expect(
        template.locator('.ant-tree-treenode').filter({ hasText: '导出' }).locator('.ant-tree-checkbox'),
    ).toHaveClass(/ant-tree-checkbox-checked/);
    await expect(preview.getByText('旧版维护（禁用）', { exact: false })).toBeVisible();
});

test('仪表盘：卡片、趋势、明细同口径，四种边界状态可区分', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const template = await open(page, 'dashboard');
    const card = template.getByRole('region', { name: '访问量', exact: true });
    const trend = template.getByRole('region', { name: '访问趋势' });
    const source = template.getByRole('combobox', { name: '样本来源' });
    const point = trend.getByRole('button', { name: '2026-12-03 · 10' });
    await expect(card).toContainText('100');
    await expect(card).toContainText('上期 50');
    await expect(template.getByText('5%', { exact: true })).toBeVisible();
    await expect(template.getByText('80', { exact: true })).toBeVisible();
    await point.press('Enter');
    await expect(trend.locator('output')).toHaveText('2026-12-03 · 10 次访问');
    const row = template.getByRole('row').filter({ hasText: '2026-12-03' });
    await expect(row.getByRole('cell')).toHaveText(['2026-12-03', '10', '2', '100', '20%', '50']);
    await template.getByRole('button', { name: '近 1 天' }).click();
    await expect(card).toContainText('90');
    await expect(card).toContainText('上期 10');
    await expect(point).toHaveCount(0);
    await expect(row).toHaveCount(0);
    await template.getByRole('button', { name: '近 2 天' }).click();
    await choose(page, source, '零基线样本');
    await expect(template.getByText('上期基线为零，不计算环比')).toBeVisible();
    await expect(card).toContainText('上期 0 · —');
    await choose(page, source, '历史不足样本');
    await expect(template.getByText('历史不足两个完整周期，仅显示现有日期')).toBeVisible();
    await expect(card).toContainText('90');
    await choose(page, source, '空样本');
    await expect(template.getByText('当前样本没有数据')).toBeVisible();
    await expect(trend).toHaveCount(0);
    await choose(page, source, '完整样本');
    await expect(card).toContainText('100');
    await template.getByRole('switch', { name: '下次操作失败' }).click();
    await template.getByRole('button', { name: '刷新数据' }).click();
    await expect(template.getByRole('alert')).toContainText('数据刷新失败，可重试');
    await expect(card).toContainText('100');
    await template.getByRole('button', { name: '重试刷新' }).click();
    await expect(template.getByRole('alert')).toHaveCount(0);
    await expect(trend.getByRole('button', { name: '2026-12-04 · 90' })).toBeVisible();
    expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const host of [false, true]) {
    for (const english of [false, true]) {
        test(`模板双端主流程 · ${host ? '宿主' : '独立站'} · ${english ? '英文深色 18px' : '中文浅色 14px'}`, async ({
            page,
            context,
        }) => {
            test.slow();
            await page.setViewportSize(english ? { width: 390, height: 844 } : { width: 1440, height: 960 });
            await context.addInitScript((isEnglish) => {
                localStorage.setItem('prism:locale', isEnglish ? 'en' : 'zh-CN');
                localStorage.setItem('mortal:mode', isEnglish ? 'dark' : 'light');
                localStorage.setItem('prism:font-size', isEnglish ? '18' : '14');
            }, english);
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            const root = host ? '/library' : library;
            await page.goto(`${root}/template-crud`);
            if (host) {
                await signIn(page, english);
            }
            for (const [id, zh, en] of templates) {
                await test.step(english ? en : zh, async () => {
                    const path = `${root}/template-${id}`;
                    const template = page.locator(`#template-${id}`);
                    await openFromSearch(page, host, english, english ? zh : en);
                    await expect(page).toHaveURL(path);
                    await page.reload();
                    await expect(page).toHaveURL(path);
                    await expect(template.getByRole('heading', { level: 1, name: english ? en : zh })).toBeVisible();
                    await expect(template.getByText(english ? 'Local demo data' : '本地演示数据')).toBeVisible();
                    const html = page.locator('html');
                    await expect(html).toHaveAttribute('data-prism-mode', english ? 'dark' : 'light');
                    expect(await html.evaluate((node) => node.style.getPropertyValue('--m-font-base'))).toBe(
                        english ? '1.125rem' : '0.875rem',
                    );
                    await checkMainFlow(page, template, id, english, host);
                    await checkLayout(page, template, english && (id === 'crud' || id === 'dashboard'));
                    expect(errors).toEqual([]);
                });
            }
        });
    }

    test(`模板历史与缓存隔离 · ${host ? '宿主' : '独立站'}`, async ({ page }) => {
        const root = host ? '/library' : library;
        const crudPath = `${root}/template-crud?from=template#template-crud`;
        await page.goto(crudPath);
        if (host) {
            await signIn(page);
        }
        const crud = page.locator('#template-crud');
        const readonly = crud.getByRole('switch', { name: '只读模式' });
        const failNext = '下次操作失败';
        await readonly.press('Space');
        await expect(readonly).toBeChecked();
        await crud.getByRole('switch', { name: failNext }).press('Space');
        await openFromSearch(page, host, false, '高级查询');
        const query = page.locator('#template-query');
        const keyword = query.getByRole('textbox', { name: '订单关键词' });
        await expect(query.getByRole('cell', { name: 'PO-101', exact: true })).toBeVisible();
        await expect(query.getByRole('switch', { name: failNext })).not.toBeChecked();
        await keyword.fill('只在查询模板保留的草稿');
        await query.getByRole('button', { name: '展开条件' }).press('Enter');
        await query.getByRole('combobox', { name: '支付状态' }).press('ArrowDown');
        const dropdown = page.locator('.ant-select-dropdown:visible');
        await expect(dropdown).toBeVisible();
        const length = await page.evaluate(() => history.length);
        await page.goBack();
        await expect(page).toHaveURL(crudPath);
        await expect(readonly).toBeChecked();
        await expect(crud.getByRole('switch', { name: failNext })).toBeChecked();
        await expect(query).toHaveCount(0);
        await expect(dropdown).toHaveCount(0);
        const overflow = await page.evaluate(() => document.body.style.overflow);
        await crud
            .getByRole('row', { name: /Atlas/ })
            .getByRole('button', { name: /查\s*看/ })
            .press('Enter');
        const dialog = page.getByRole('dialog', { name: '查看商品' });
        await expect(dialog).toBeVisible();
        await page.goForward();
        await expect(page).toHaveURL(`${root}/template-query`);
        await expect(dialog).toBeHidden();
        await expect(dropdown).toHaveCount(0);
        await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflow);
        await expect(keyword).toHaveValue('只在查询模板保留的草稿');
        if (host) {
            await page.locator('.workspace-header').getByRole('button', { name: '刷新', exact: true }).press('Enter');
        } else {
            await page.reload();
        }
        await expect(keyword).toHaveValue('');
        expect(await page.evaluate(() => history.length)).toBe(length);
        if (host) {
            await page.goBack();
            await expect(page).toHaveURL(crudPath);
            await expect(readonly).toBeChecked();
        }
    });
}

test('受限演示账号无法检索或通过深链挂载任何模板，原授权仍可访问', async ({ page }) => {
    let entries = 0;
    page.on('request', (request) => {
        if (request.url() === `${library}/`) {
            entries++;
        }
    });
    await page.goto('/library/template-permissions?from=test#template-permissions');
    await signIn(page, false, true);
    const denied = page.getByRole('heading', { name: '无权访问此页面' });
    const outlet = page.locator('#micro-container');
    await expect(denied).toBeVisible();
    await page.keyboard.press('Control+k');
    const search = page.getByRole('combobox', { name: '搜索页面' });
    for (const keyword of ['企业页面模板', 'Enterprise templates', '权限树']) {
        await search.fill(keyword);
        await expect(page.getByText('没有匹配的页面')).toBeVisible();
        await expect(page.getByRole('listbox', { name: '搜索页面' }).getByRole('option')).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    for (const [id] of templates) {
        const path = `/library/template-${id}?from=test#template-${id}`;
        await page.goto(path);
        await expect(page).toHaveURL(path);
        await expect(denied).toBeVisible();
        await expect(outlet).toBeEmpty();
    }
    expect(entries).toBe(0);
    await page.goto('/tasks/list');
    await expect(outlet.getByRole('searchbox', { name: '搜索任务标题' })).toBeVisible();
});
