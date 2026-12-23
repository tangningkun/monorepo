import { expect, test, type Page } from '@playwright/test';

const taskKey = 'mortal:mock:tasks';

/** 仅拒绝下一次任务快照写入，保留其他偏好及登录数据的正常读写。 */
async function failNextSave(page: Page) {
    await page.evaluate((key) => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (name, value) {
            if (this === sessionStorage && name === key) {
                Storage.prototype.setItem = setItem;
                throw new DOMException('Storage full', 'QuotaExceededError');
            }
            setItem.call(this, name, value);
        };
    }, taskKey);
}

test('任务读取失败时禁止新增，原地重读后可编辑，保存失败保留弹窗草稿', async ({ page }) => {
    await page.addInitScript((key) => {
        sessionStorage.setItem(key, JSON.stringify([{ id: 42, title: '原始待办', done: false }]));
        const getItem = Storage.prototype.getItem;
        Storage.prototype.getItem = function (name) {
            if (this === sessionStorage && name === key) {
                Storage.prototype.getItem = getItem;
                throw new DOMException('Storage blocked', 'SecurityError');
            }
            return getItem.call(this, name);
        };
    }, taskKey);
    await page.goto('http://127.0.0.1:5373/list');
    await expect(page.getByRole('alert')).toContainText('无法读取');
    await expect(page.getByRole('textbox', { name: '新建任务' })).toHaveCount(0);
    await page.getByRole('button', { name: '重新读取' }).click();
    const original = page.getByRole('button', { name: '编辑 原始待办' });
    await original.click();
    const dialog = page.getByRole('dialog');
    const draft = dialog.getByRole('textbox', { name: '任务标题' });
    const save = dialog.getByRole('button', { name: '保存' });
    await draft.fill('恢复后的待办');
    await failNextSave(page);
    await save.click();
    await expect(dialog.getByRole('alert')).toContainText('任务未保存');
    await expect(draft).toHaveValue('恢复后的待办');
    await expect(original).toBeVisible();
    await save.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: '编辑 恢复后的待办' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
});

test('日程创建失败后保留输入，重试成功且刷新后只有一条新任务', async ({ page }) => {
    await page.goto('http://127.0.0.1:5371/schedule');
    const title = '日程保存重试';
    const input = page.getByRole('textbox', { name: /安排任务/ });
    const task = page.getByText(title, { exact: true });
    await input.fill(title);
    await failNextSave(page);
    await input.press('Enter');
    await expect(page.getByRole('alert')).toContainText('任务未保存');
    await expect(input).toHaveValue(title);
    await expect(task).toHaveCount(0);
    await input.press('Enter');
    await expect(input).toHaveValue('');
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(task).toHaveCount(1);
    await page.reload();
    await expect(task).toHaveCount(1);
});
