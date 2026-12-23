import { expect, test, type Page } from '@playwright/test';

const LIBRARY_URL = 'http://127.0.0.1:5374/copy-text';

/** 记录当前页的写入尝试，测试成功与拒绝访问时均不读写系统剪贴板。 */
async function interceptClipboard(page: Page, denied = false) {
    const writes: string[] = [];
    await page.exposeFunction('testWriteText', (text: string) => {
        writes.push(text);
        if (denied) {
            throw new Error('Clipboard access denied');
        }
    });
    await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: Reflect.get(window, 'testWriteText') } });
    });
    return writes;
}

test('键盘复制编号，成功提示保留两秒且不影响其他示例', async ({ page }) => {
    await page.clock.install();
    await page.goto(LIBRARY_URL);
    const writes = await interceptClipboard(page);
    const ticket = page.getByRole('group', { name: '复制工单编号' });
    const button = ticket.getByRole('button', { name: '复制编号' });
    const note = page.getByRole('group', { name: '编辑交接备注' });
    await expect(button).toBeVisible();
    await expect(note.getByRole('textbox')).toBeVisible();
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    await button.press('Enter');
    await expect(ticket.getByRole('status')).toHaveText('编号已复制');
    expect(writes).toEqual(['PRISM-2048']);
    await expect(note.getByRole('status')).toBeEmpty();
    await page.clock.fastForward(1999);
    await expect(ticket.getByRole('status')).toHaveText('编号已复制');
    await page.clock.fastForward(1);
    await expect(ticket.getByRole('status')).toBeEmpty();
});

test('复制最新备注，拒绝写入时选中原文，继续编辑立即清除提示', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(LIBRARY_URL);
    const writes = await interceptClipboard(page, true);
    const note = page.getByRole('group', { name: '编辑交接备注' });
    const editor = note.getByRole('textbox', { name: '交接备注' });
    const copy = note.getByRole('button', { name: '复制备注' });
    await editor.fill('   ');
    await expect(copy).toBeDisabled();
    const draft = '  PRISM-2048 核对移动端布局  ';
    await editor.fill(draft);
    await copy.click();
    await expect(note.getByRole('status')).toContainText('请手动复制');
    expect(writes).toEqual([draft]);
    await expect(editor).toBeFocused();
    await expect(editor).toHaveJSProperty('selectionStart', 0);
    await expect(editor).toHaveJSProperty('selectionEnd', draft.length);
    await editor.fill('更新交接备注');
    await expect(note.getByRole('status')).toBeEmpty();
    await copy.click();
    await expect(note.getByRole('status')).toContainText('请手动复制');
    expect(writes).toEqual([draft, '更新交接备注']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('嵌入示例获取链接失败时不写剪贴板，重试后显示可手动复制的链接', async ({ page }) => {
    await page.goto('/library/copy-text');
    await page.getByRole('button', { name: '一键填入' }).click();
    await page.locator('form').getByRole('button', { name: '登录', exact: true }).click();
    const demo = page.getByRole('group', { name: '重试获取分享链接' });
    await expect(demo).toBeVisible();
    const writes = await interceptClipboard(page, true);
    await demo.getByRole('button', { name: '复制分享链接' }).click();
    await expect(demo.getByRole('alert')).toContainText('链接获取失败');
    await expect(demo.getByRole('textbox')).toHaveCount(0);
    expect(writes).toEqual([]);
    await demo.getByRole('button', { name: '重试复制' }).press('Enter');
    await expect(demo.getByRole('status')).toHaveText('请手动复制链接。');
    await expect(demo.getByRole('alert')).toHaveCount(0);
    const link = 'https://example.org/share/PRISM-2048';
    expect(writes).toEqual([link]);
    await page.getByRole('button', { name: '切换语言' }).click();
    await page.getByRole('menuitem', { name: 'English' }).click();
    const translated = page.getByRole('group', { name: 'Retry loading a share link' });
    const field = translated.getByRole('textbox', { name: 'Share link' });
    await expect(field).toHaveValue(link);
    await expect(field).not.toBeEditable();
    await expect(translated.getByRole('status')).toHaveText('Copy the link manually.');
});

test('源码复制期间切页，迟到的拒绝不展开旧源码，重新复制可选中原文', async ({ page }) => {
    await page.goto(LIBRARY_URL);
    await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: {
                writeText: () =>
                    new Promise<void>((_, reject) => {
                        window.addEventListener('deny-copy', () => reject(new Error('denied')), { once: true });
                        document.body.dataset.copyStarted = 'true';
                    }),
            },
        });
    });
    const scenario = page.locator('#copy-text-demo');
    const button = scenario.getByRole('button', { name: '复制代码' });
    await button.click();
    await expect(page.locator('body')).toHaveAttribute('data-copy-started', 'true');
    await page.getByRole('link', { name: '图标库' }).click();
    await expect(page.locator('.icon-library')).toBeVisible();
    await page.evaluate(() => {
        document.body.removeAttribute('data-copy-started');
        window.dispatchEvent(new Event('deny-copy'));
    });
    await page.goBack();
    await expect(button).toBeVisible();
    await expect(scenario.getByRole('alert')).toHaveCount(0);
    await expect(scenario.locator('pre')).toBeHidden();
    await button.click();
    await expect(page.locator('body')).toHaveAttribute('data-copy-started', 'true');
    await page.evaluate(() => window.dispatchEvent(new Event('deny-copy')));
    await expect(scenario.getByRole('alert')).toContainText('手动复制');
    const code = scenario.locator('pre code');
    await expect(code).toBeVisible();
    await expect(code).toContainText('useTextCopy');
    // 按 DOM 范围核对源码。浏览器展示的选区文本可能省略文件末尾的换行。
    expect(await page.evaluate(() => window.getSelection()?.getRangeAt(0).toString())).toEqual(
        await code.textContent(),
    );
});

test('图库按当前格式复制 Vue 与 SVG，写入失败可手动复制相同内容', async ({ page }) => {
    await page.goto('http://127.0.0.1:5374/icons');
    const writes = await interceptClipboard(page, true);
    const code = page.locator('.icon-example pre code');
    await page.getByRole('button', { name: '复制 Vue' }).click();
    await expect(page.locator('.icon-feedback')).toContainText('手动复制');
    expect(writes).toEqual([await code.textContent()]);
    expect(writes[0]).toContain('<prism-icon');
    await page.getByRole('combobox', { name: '代码格式' }).press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('.icon-feedback')).toBeEmpty();
    await page.getByRole('button', { name: '复制 SVG' }).click();
    await expect(page.locator('.icon-feedback')).toContainText('手动复制');
    expect(writes[1]).toContain('<svg');
    expect(writes[1]).toEqual(await code.textContent());
    expect(await page.evaluate(() => window.getSelection()?.toString())).toEqual(writes[1]);
});
