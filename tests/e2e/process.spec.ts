import { expect, test } from '@playwright/test';

const LIBRARY_URL = 'http://127.0.0.1:5374';

test('独立组件库：租户配额修正后可重试，投递结果未知时只能先查回执', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${LIBRARY_URL}/steps`);
    const tenant = page.getByRole('group', { name: '租户开通与重试' });
    await tenant.getByRole('button', { name: '开始开通' }).click();
    await tenant.getByRole('button', { name: '分配空间' }).click();
    await expect(tenant.getByRole('status')).toContainText('分配失败');
    const retry = tenant.getByRole('button', { name: '重试分配' });
    await expect(retry).toBeDisabled();
    await tenant.getByRole('radio', { name: '20 GB' }).check();
    await retry.click();
    await expect(tenant.getByRole('status')).toContainText('租户已开通 · 20 GB');
    const shipment = page.getByRole('group', { name: '运单节点回看' });
    await shipment.getByRole('button', { name: /揽收/ }).press('Enter');
    await expect(shipment.getByRole('status')).toContainText('杭州仓已揽收');
    await page.goto(`${LIBRARY_URL}/timeline`);
    const receipt = page.getByRole('group', { name: '投递回执' });
    await expect(receipt.getByRole('status')).toContainText('结果未知');
    const resend = receipt.getByRole('button', { name: '重试投递' });
    await expect(resend).toHaveCount(0);
    await receipt.getByRole('button', { name: '查询结果' }).click();
    await expect(receipt.getByRole('status')).toContainText('已确认失败');
    await resend.click();
    await expect(receipt.getByRole('status')).toContainText('投递完成');
    await expect(receipt.getByText(/首次投递失败/)).toBeVisible();
});

test('独立组件库：导出失败保留检查点，手动重试完成剩余批次', async ({ page }) => {
    await page.goto(`${LIBRARY_URL}/progress`);
    const task = page.getByRole('group', { name: '分批导出' });
    const progress = task.getByRole('progressbar', { name: '订单导出进度' });
    await task.getByRole('button', { name: '开始导出' }).click();
    await expect(task.getByRole('status')).toContainText('第三批导出失败');
    await expect(progress).toHaveAttribute('aria-valuenow', '40');
    await task.getByRole('button', { name: '重试第三批' }).click();
    await expect(task.getByRole('status')).toContainText('导出完成');
    await expect(progress).toHaveAttribute('aria-valuenow', '100');
});
