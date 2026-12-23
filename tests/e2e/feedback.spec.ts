import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://127.0.0.1:5374', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test('窄屏详情区分空值与 0、否，保存失败后可修改草稿并重试', async ({ page }) => {
    await page.goto('/descriptions');
    const account = page.getByRole('group', { name: '账号与空值' });
    await account.getByRole('radio', { name: 'Mia' }).check();
    await expect(account.getByRole('row', { name: /邮箱/ }).getByRole('cell')).toHaveText('未填写');
    await expect(account.getByRole('row', { name: /角色数/ }).getByRole('cell')).toHaveText('0');
    await expect(account.getByRole('row', { name: /允许登录/ }).getByRole('cell')).toHaveText('否');

    const role = page.getByRole('group', { name: '角色授权范围' });
    await role.getByRole('button', { name: '查看资源' }).click();
    await expect(role.getByText(/^finance\.reports\.consolidated/)).toBeVisible();
    expect(await role.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);

    await page.goto('/alert');
    const review = page.getByRole('group', { name: '备注保存失败' });
    const note = review.getByRole('textbox', { name: '审核备注' });
    await note.fill('待核对');
    await review.getByRole('button', { name: '保存备注' }).click();
    await expect(review.getByRole('alert')).toContainText('保存超时');
    await expect(note).toHaveValue('待核对');
    await note.fill('已核对部门');
    await review.getByRole('button', { name: '重试保存' }).press('Enter');
    await expect(review.getByRole('alert')).toBeHidden();
    await expect(review.getByRole('status')).toHaveText('已保存：已核对部门');
    await expect(note).toBeFocused();
});

test('减少动画时骨架静止，首次读取后刷新与失败都保留旧数量', async ({ page }) => {
    await page.clock.install();
    await page.goto('/skeleton');
    const contact = page.getByRole('group', { name: '联系人预览' });
    const mia = contact.getByRole('radio', { name: 'Mia' });
    const requests = page.getByRole('group', { name: '刷新待审数量' });
    const load = requests.getByRole('button', { name: '读取待审数量' });
    await expect(load).toBeVisible();
    await expect(mia).toBeVisible();
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    await mia.press('Space');
    await expect(contact.locator('.ant-skeleton-title')).toHaveCSS('animation-name', 'none');
    await load.press('Enter');
    await expect(requests.getByRole('status')).toContainText('正在读取');
    await expect(requests.locator('[aria-busy="true"] .ant-skeleton')).toBeVisible();
    await page.clock.fastForward(2000);
    await expect(contact.getByText('mia@example.org')).toBeVisible();
    const previous = requests.getByText('待审申请：0');
    await expect(previous).toBeVisible();
    await requests.getByRole('button', { name: '模拟刷新失败' }).press('Enter');
    await expect(requests.getByRole('status')).toContainText('正在刷新');
    await expect(previous).toBeVisible();
    await expect(requests.locator('.ant-skeleton')).toHaveCount(0);
    await page.clock.fastForward(2000);
    await expect(requests.getByRole('alert')).toContainText('刷新失败');
    await expect(previous).toBeVisible();
    await requests.getByRole('button', { name: '重试刷新' }).press('Enter');
    await page.clock.fastForward(2000);
    await expect(requests.getByRole('alert')).toBeHidden();
    await expect(requests.getByText('待审申请：1')).toBeVisible();
});
