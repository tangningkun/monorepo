import { expect, test, type Page } from '@playwright/test';

const origin = 'http://127.0.0.1:5375';
const account = { id: 'sample-01', userName: 'Morgan', tenantId: null, email: null, isActive: false };

/** 在独立的 Arch 模式宿主拦截同源接口，仅提供本用例的临时会话，不访问外部服务。 */
async function prepare(page: Page) {
    await page.route(`${origin}/api/arch/web/session`, (route) =>
        route.fulfill({
            json: {
                user: { id: 'operator', displayName: 'Operator' },
                roles: [],
                permissions: ['Arch.Identity.Manage'],
            },
        }),
    );
}

test('用户管理首次骨架、详情焦点和第二页失败后按原偏移重试', async ({ page }) => {
    await prepare(page);
    const skips: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
        release = resolve;
    });
    await page.route(`${origin}/api/arch/web/users?*`, async (route) => {
        const request = route.request();
        const params = new URL(request.url()).searchParams;
        expect(request.method()).toBe('GET');
        expect(params.get('take')).toBe('20');
        skips.push(params.get('skip')!);
        if (skips.length === 1) {
            await gate;
            return route.fulfill({ json: { items: [account], hasMore: true } });
        }
        if (skips.length === 2) {
            return route.fulfill({ status: 503 });
        }
        return route.fulfill({
            json: {
                items: [{ ...account, userName: 'Taylor', email: `${'long'.repeat(32)}@example.test` }],
                hasMore: false,
            },
        });
    });
    await page.goto(`${origin}/system/users`);
    const users = page.locator('.user-directory');
    try {
        await expect(users.locator('.ant-skeleton')).toBeVisible();
        await expect(users.getByText('正在加载用户…')).toHaveCount(1);
    } finally {
        release();
    }
    const details = users.getByRole('button', { name: '查看 Morgan 的详情' });
    await details.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('当前列表快照');
    await expect(dialog).toContainText('已停用');
    await expect(dialog.getByText('未提供', { exact: true })).toHaveCount(2);
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(details).toBeFocused();
    await users.getByRole('button', { name: '下一页' }).click();
    await expect(users.getByRole('alert')).toContainText('无法读取用户列表');
    await expect(users.getByText('Morgan', { exact: true })).toBeVisible();
    await users.getByRole('button', { name: '重新加载' }).click();
    await expect(users.getByText('第 2 页')).toBeVisible();
    await expect(users.getByRole('button', { name: '下一页' })).toBeDisabled();
    await page.setViewportSize({ width: 390, height: 844 });
    await users.getByRole('button', { name: '查看 Taylor 的详情' }).click();
    await expect(dialog).toContainText('@example.test');
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(skips).toEqual(['0', '20', '20']);
});

test('用户编辑定位服务端字段错误，冲突只刷新列表，不覆盖草稿或自动重放写入', async ({ page }) => {
    await prepare(page);
    let reads = 0;
    let saves = 0;
    await page.route(`${origin}/api/arch/web/users?*`, (route) => {
        reads++;
        return route.fulfill({
            json: { items: [{ ...account, userName: reads === 1 ? 'Morgan' : 'Newer' }], hasMore: false },
        });
    });
    await page.route(`${origin}/account/antiforgery`, (route) =>
        route.fulfill({ json: { requestToken: 'test-only' } }),
    );
    await page.route(`${origin}/api/arch/web/users/sample-01`, (route) => {
        const request = route.request();
        expect(request.method()).toBe('PUT');
        expect(request.postDataJSON().original.userName).toBe('Morgan');
        expect(request.postDataJSON().changes.userName).toBe('Draft');
        saves++;
        return saves === 1
            ? route.fulfill({ status: 422, json: { fields: [{ field: 'Changes.Email', message: 'invalid' }] } })
            : route.fulfill({ status: 409, json: {} });
    });
    await page.goto(`${origin}/system/users`);
    await page.getByRole('button', { name: '编辑 Morgan' }).click();
    const dialog = page.getByRole('dialog');
    const name = dialog.getByRole('textbox', { name: /用户名/ });
    const email = dialog.getByRole('textbox', { name: /电子邮件/ });
    await name.fill('Draft');
    const save = dialog.getByRole('button', { name: '保存修改' });
    await save.click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await email.fill('sample@example.test');
    await save.click();
    await expect(dialog.getByRole('alert')).toContainText('其他操作已更新该账号');
    await expect(page.locator('.user-directory').getByText('Newer', { exact: true })).toBeVisible();
    await expect(name).toHaveValue('Draft');
    await expect(email).toHaveValue('sample@example.test');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect([reads, saves]).toEqual([2, 2]);
});

test('会话撤权后关闭用户详情并清除目录内容', async ({ page }) => {
    await prepare(page);
    await page.route(`${origin}/api/arch/web/users?*`, (route) =>
        route.fulfill({ json: { items: [account], hasMore: false } }),
    );
    await page.goto(`${origin}/system/users`);
    await page.getByRole('button', { name: '查看 Morgan 的详情' }).click();
    await expect(page.getByRole('dialog')).toContainText('sample-01');
    await page.route(`${origin}/api/arch/web/session`, (route) =>
        route.fulfill({
            json: { user: { id: 'operator', displayName: 'Operator' }, roles: [], permissions: [] },
        }),
    );
    const refresh = page.waitForResponse(`${origin}/api/arch/web/session`);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await refresh;
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Morgan', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '新增用户' })).toHaveCount(0);
});

test('保存成功后显示状态提示，刷新失败仍显示旧记录且只重试读取', async ({ page }) => {
    await prepare(page);
    let writes = 0;
    let reads = 0;
    await page.route(`${origin}/api/arch/web/users?*`, (route) => {
        reads++;
        if (reads === 2) {
            return route.fulfill({ status: 503 });
        }
        return route.fulfill({
            json: { items: [{ ...account, userName: writes ? 'Updated' : 'Morgan' }], hasMore: false },
        });
    });
    await page.route(`${origin}/account/antiforgery`, (route) =>
        route.fulfill({ json: { requestToken: 'test-only' } }),
    );
    await page.route(`${origin}/api/arch/web/users/sample-01`, (route) => {
        expect(route.request().postDataJSON().changes.userName).toBe('Updated');
        writes++;
        return route.fulfill({ status: 204 });
    });
    await page.goto(`${origin}/system/users`);
    const users = page.locator('.user-directory');
    await users.getByRole('button', { name: '编辑 Morgan' }).click();
    await page.getByRole('textbox', { name: /用户名/ }).fill('Updated');
    await page.getByRole('button', { name: '保存修改' }).click();
    await expect(users.getByRole('alert')).toContainText('无法读取用户列表');
    await expect(users.getByRole('status')).toContainText('用户 Updated 已更新');
    await expect(users.getByText('Morgan', { exact: true })).toBeVisible();
    await users.getByRole('button', { name: '重新加载' }).click();
    await expect(users.getByText('Updated', { exact: true })).toBeVisible();
    await expect(users.getByRole('alert')).toHaveCount(0);
    expect([reads, writes]).toEqual([3, 1]);
});
