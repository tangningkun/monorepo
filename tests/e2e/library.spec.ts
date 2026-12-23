import { expect, test, type Locator } from '@playwright/test';

const LIBRARY = 'http://127.0.0.1:5374';

/** 模拟输入法选词按键，同时覆盖 Ant 读取的 which 和预览层读取的 keyCode。 */
async function composeKey(field: Locator, key: 'Enter' | 'Escape') {
    const keyCode = key === 'Enter' ? 13 : 27;
    await field.dispatchEvent('keydown', { key, keyCode, which: keyCode, isComposing: true });
}

/** 仅在隔离的 Select 测试页统计 1.2 秒模拟查询，保留原定时器、取消句柄及回调行为。 */
function observeRoomQueries() {
    const counts = { started: 0, completed: 0 };
    window.setTimeout = new Proxy(window.setTimeout, {
        /** 记录实际执行而非仅观察 DOM，避免卸载后迟到的回调被误判为已取消。 */
        apply(target, receiver, args) {
            if (args[1] === 1200 && typeof args[0] === 'function') {
                counts.started++;
                const callback = args[0];
                args[0] = (...params: unknown[]) => {
                    counts.completed++;
                    return callback(...params);
                };
            }
            return Reflect.apply(target, receiver, args);
        },
    });
    return counts;
}

test('组件检索匹配分组、双语标题与标识，输入法确认不跳转，窄屏可搜索', async ({ page }) => {
    await page.goto(`${LIBRARY}/button`);
    const nav = page.getByRole('navigation', { name: '组件导航' });
    const search = nav.getByRole('textbox', { name: '搜索组件' });
    const input = nav.getByRole('link', { name: '输入框', exact: true });
    await search.fill(' 数据录入 ');
    await expect(input).toBeVisible();
    await expect(nav.getByRole('link', { name: '按钮' })).toHaveCount(0);
    await search.fill('unknown-component');
    await search.press('Enter');
    await expect(nav.getByRole('status')).toHaveText('没有匹配的组件');
    await search.fill('InPuT');
    await composeKey(search, 'Enter');
    await expect(search).toHaveValue('InPuT');
    await expect(page).toHaveURL(`${LIBRARY}/button`);
    await search.press('Enter');
    await expect(page).toHaveURL(`${LIBRARY}/input`);
    await expect(search).toHaveValue('');
    await search.fill('number-input');
    await nav.getByRole('link', { name: '数字输入框' }).click();
    await expect(search).toHaveValue('');
    await expect(page).toHaveURL(`${LIBRARY}/number-input`);
    await page.setViewportSize({ width: 390, height: 844 });
    const picker = nav.getByRole('combobox');
    await picker.fill('date-picker');
    await expect(page.locator('.ant-select-item-option:visible')).toHaveText(['日期选择器']);
    await picker.press('Enter');
    await expect(page).toHaveURL(`${LIBRARY}/date-picker`);
});

test('输入框回车搜索、清空、字数限制、兑换码切换和失焦校验', async ({ page }) => {
    await page.goto(`${LIBRARY}/input`);
    const demo = page.locator('#input-demo');
    const field = demo.getByRole('searchbox', { name: '项目名称' });
    const result = demo.locator('output');
    await expect(field).toHaveValue('Prism');
    await field.fill('  示例 A  ');
    await composeKey(field, 'Enter');
    await expect(result).toHaveText('上次搜索： —');
    await field.press('Enter');
    await expect(result).toHaveText('上次搜索： 示例 A');
    await field.press('Control+a');
    await field.press('Backspace');
    await expect(result).toHaveText('上次搜索： —');
    await field.fill('a'.repeat(31));
    await expect(field).toHaveValue('a'.repeat(30));
    await expect(demo).toContainText('30/30');
    await field.press('Enter');
    await demo.locator('.ant-input-clear-icon').click();
    await expect(field).toHaveValue('');
    await expect(result).toHaveText('上次搜索： —');
    await field.fill('   ');
    await field.press('Enter');
    await expect(result).toHaveText('上次搜索： —');

    const voucher = page.getByLabel('兑换码', { exact: true });
    const reveal = page.getByRole('button', { name: '显示兑换码' });
    await expect(voucher).toHaveAttribute('type', 'password');
    await expect(reveal).toHaveAttribute('aria-controls', (await voucher.getAttribute('id'))!);
    await reveal.press('Space');
    await expect(reveal).toBeFocused();
    await expect(reveal).toHaveAttribute('aria-pressed', 'true');
    await expect(voucher).toHaveAttribute('type', 'text');
    await voucher.fill('ABC-23');
    await reveal.press('Enter');
    await expect(reveal).toHaveAttribute('aria-pressed', 'false');
    await expect(voucher).toHaveAttribute('type', 'password');
    await expect(voucher).toHaveValue('ABC-23');

    const handle = page.getByRole('textbox', { name: '公开用户名' });
    await handle.fill('12');
    await expect(handle).toHaveAttribute('aria-invalid', 'false');
    await handle.press('Tab');
    await expect(handle).toHaveAttribute('aria-invalid', 'true');
    await expect(handle).toHaveAccessibleDescription(/请检查格式/);
    await handle.fill('prism_web');
    await expect(handle).toHaveAccessibleDescription('格式正确');
    await expect(handle).toHaveAttribute('aria-invalid', 'false');
});

test('全屏沿用同一编辑草稿，输入法、取消、保存和退出逐层回焦', async ({ page }) => {
    await page.goto(`${LIBRARY}/input`);
    const edit = page.getByRole('button', { name: '编辑名称' });
    const field = page.getByRole('textbox', { name: '工作区名称' });
    const open = page.getByRole('button', { name: '全屏预览 · 解锁并聚焦名称' });
    const preview = page.getByRole('dialog', { name: '解锁并聚焦名称' });
    await expect(field).not.toBeEditable();
    await edit.press('Enter');
    await expect(field).toBeFocused();
    await field.fill('已保存');
    await field.press('Enter');
    await expect(edit).toBeFocused();
    await edit.click();
    await field.fill('编辑草稿');
    const original = await field.elementHandle();
    await open.press('Enter');
    await expect(preview.locator(':focus')).toHaveCount(1);
    await expect(preview.getByRole('textbox')).toHaveValue('编辑草稿');
    expect(await field.evaluate((node, previous) => node === previous, original)).toBe(true);
    await field.focus();
    await composeKey(field, 'Enter');
    await composeKey(field, 'Escape');
    await expect(field).toBeEditable();
    await field.press('Escape');
    await expect(preview).toBeVisible();
    await expect(field).toHaveValue('已保存');
    await expect(edit).toBeFocused();
    await edit.click();
    await field.fill('全屏中保存');
    await preview.getByRole('button', { name: '完成' }).click();
    await page.keyboard.press('Escape');
    await expect(preview).toBeHidden();
    await expect(open).toBeFocused();
    await expect(page.locator('#input-edit-demo input')).toHaveValue('全屏中保存');
    await open.click();
    await expect(preview.getByRole('textbox')).toHaveValue('全屏中保存');
    await edit.click();
    await field.fill('不保存');
    await preview.getByRole('button', { name: '取消' }).click();
    await expect(field).toHaveValue('全屏中保存');
});

test('会议室快速切换时段后只显示最后一轮结果，查询中与无匹配可以区分', async ({ page }) => {
    await page.clock.install();
    await page.goto(`${LIBRARY}/select`);
    const demo = page.locator('#select-loading-demo');
    const slot = demo.getByRole('switch');
    const room = demo.getByRole('combobox');
    const options = page.locator('.ant-select-item-option:visible');
    const dropdown = page.locator('.ant-select-dropdown:visible');
    await room.click();
    await expect(options).toHaveText(['一号会议室', '二号会议室']);
    await options.first().click();
    await expect(demo.locator('.ant-select-selection-item')).toHaveText('一号会议室');
    await expect(dropdown).toHaveCount(0);
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    const queries = await page.evaluateHandle(observeRoomQueries);
    await slot.press('Space');
    await expect(demo.locator('.ant-select-selection-item')).toHaveCount(0);
    await page.clock.runFor(200);
    await slot.press('Space');
    await page.clock.runFor(200);
    await slot.press('Space');
    await room.press('ArrowDown');
    await page.clock.runFor(1050);
    await expect(dropdown).toHaveText('查询空闲会议室…');
    await expect(options).toHaveCount(0);
    await page.clock.runFor(300);
    await expect(options).toHaveText(['二号会议室', '三号会议室']);
    expect(await queries.jsonValue()).toEqual({ started: 3, completed: 1 });
    await room.fill('一号');
    await expect(dropdown).toContainText('没有匹配的会议室');
    await room.fill('Room C');
    await expect(options).toHaveText(['三号会议室']);
    await room.press('Enter');
    await expect(demo.locator('.ant-select-selection-item')).toHaveText('三号会议室');
});

test('会议室停用期间不回写，返回同一缓存只重启被打断的查询', async ({ page }) => {
    await page.clock.install();
    await page.goto(`${LIBRARY}/select`);
    const demo = page.locator('#select-loading-demo');
    const room = demo.getByRole('combobox');
    const status = demo.locator('output');
    const tag = page.locator('.library-nav a[href="/tag"]');
    await room.fill('一号');
    await room.press('Enter');
    await expect(demo.locator('.ant-select-selection-item')).toHaveText('一号会议室');
    const original = await status.elementHandle();
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    const queries = await page.evaluateHandle(observeRoomQueries);
    await demo.getByRole('switch').press('Space');
    await room.press('ArrowDown');
    await page.clock.runFor(200);
    await expect(room).toHaveAttribute('aria-expanded', 'true');
    await tag.press('Enter');
    await expect(page.locator('#tag-demo')).toBeVisible();
    const inactive = await original.evaluate((node) => node.textContent);
    await page.clock.runFor(1500);
    await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);
    expect(await original.evaluate((node) => node.textContent)).toBe(inactive);
    expect(await queries.jsonValue()).toEqual({ started: 1, completed: 0 });
    await page.goBack();
    await expect(status).toHaveText('查询空闲会议室…');
    expect(await status.evaluate((node, old) => node === old, original)).toBe(true);
    await expect(room).toHaveAttribute('aria-expanded', 'false');
    await page.clock.runFor(1300);
    await expect(status).toHaveText('14:00–15:00');
    await room.press('ArrowDown');
    await page.clock.runFor(100);
    await expect(page.locator('.ant-select-item-option:visible')).toHaveText(['二号会议室', '三号会议室']);
    await room.fill('三号');
    await room.press('Enter');
    await tag.press('Enter');
    await expect(page.locator('#tag-demo')).toBeVisible();
    await page.goBack();
    await expect(demo.locator('.ant-select-selection-item')).toHaveText('三号会议室');
    await expect(status).toHaveText('14:00–15:00');
    expect(await queries.jsonValue()).toEqual({ started: 2, completed: 1 });
});

test('宿主关闭选择器标签会卸载会议室查询，重新打开从上午开始', async ({ page }) => {
    await page.clock.install();
    await page.goto('/library/select');
    await page.getByRole('button', { name: '一键填入' }).click();
    await page.locator('form').getByRole('button', { name: '登录', exact: true }).click();
    const demo = page.locator('#micro-container #select-loading-demo');
    const status = demo.locator('output');
    const original = await status.elementHandle();
    await page.clock.pauseAt(new Date(Date.now() + 60_000));
    const queries = await page.evaluateHandle(observeRoomQueries);
    await demo.getByRole('switch').press('Space');
    await expect(status).toHaveText('查询空闲会议室…');
    await demo.getByRole('combobox').press('ArrowDown');
    await page.clock.runFor(200);
    await expect(page.locator('.ant-select-dropdown:visible')).toBeVisible();
    await page
        .getByRole('navigation', { name: '页面标签' })
        .getByRole('button', { name: '关闭 选择器' })
        .press('Enter');
    await expect(demo).toHaveCount(0);
    await page.clock.runFor(1500);
    expect(await queries.jsonValue()).toEqual({ started: 1, completed: 0 });
    await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);
    await page.clock.resume();
    const nav = page.getByRole('navigation', { name: '应用导航' });
    const library = nav.getByRole('button', { name: '组件库', exact: true });
    if ((await library.getAttribute('aria-expanded')) === 'false') {
        await library.click();
    }
    await nav.getByRole('link', { name: '选择器', exact: true }).click();
    await expect(status).toHaveText('09:00–10:00');
    expect(await status.evaluate((node, old) => node !== old, original)).toBe(true);
    await expect(demo.getByRole('switch')).not.toBeChecked();
    await expect(demo.locator('.ant-select-selection-item')).toHaveCount(0);
    expect(await queries.jsonValue()).toEqual({ started: 1, completed: 0 });
});

test('配送方式区分零运费与清空，键盘跳过休假中的审核人', async ({ page }) => {
    await page.goto(`${LIBRARY}/select`);
    const delivery = page.locator('#select-delivery-demo');
    const method = delivery.getByRole('combobox');
    const fee = delivery.locator('output');
    await expect(fee).toContainText('¥0');
    await method.fill('普通');
    await method.press('Enter');
    await expect(fee).toContainText('¥8');
    await delivery.locator('.ant-select').hover();
    await delivery.locator('.ant-select-clear').click();
    await expect(fee).toHaveText('未选择配送方式');
    await method.fill('自提');
    await method.press('Enter');
    await expect(fee).toContainText('¥0');
    await expect(page.locator('.ant-select-dropdown:visible')).toHaveCount(0);

    const members = page.locator('#select-members-demo');
    const reviewer = members.getByRole('combobox');
    const active = page.locator('.ant-select-item-option-active:visible');
    await members.locator('.ant-select-selector').click();
    await expect(active).toContainText('林溪');
    await reviewer.press('ArrowDown');
    await expect(active).toContainText('陈雨');
    await reviewer.press('ArrowDown');
    await expect(active).toContainText('林溪');
    await reviewer.fill('Zhou');
    await expect(page.locator('.ant-select-item-option:visible')).toContainText('休假中');
    await reviewer.press('Enter');
    await expect(members.locator('output')).toContainText('@lin');
    await reviewer.fill('Chen');
    await reviewer.press('Enter');
    await expect(members.locator('output')).toContainText('@chen');
    await members.locator('.ant-select-selector').click();
    await expect(page.locator('.ant-select-item-option:visible').filter({ hasText: '陈雨' })).toContainText('已分配');
});

test('全屏选择器保留首次输入和粘贴，输入法不误选，Esc 逐层退出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${LIBRARY}/select`);
    const demo = page.locator('#select-search-demo');
    const open = demo.getByRole('button', { name: /全屏预览/ });
    await open.click();
    const preview = page.getByRole('dialog');
    const format = preview.getByRole('combobox');
    const options = page.locator('.ant-select-item-option:visible');
    await format.press('v');
    await expect(options).toHaveText(['CSV 表格']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await format.press('Escape');
    await expect(options).toHaveCount(0);
    // 用页面内的剪贴板数据模拟一次粘贴和默认插入，不读写系统剪贴板。
    await format.evaluate((input: HTMLInputElement) => {
        const clipboardData = new DataTransfer();
        clipboardData.setData('text/plain', 'image');
        input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
        input.value = clipboardData.getData('text/plain');
        input.dispatchEvent(
            new InputEvent('input', { inputType: 'insertFromPaste', data: input.value, bubbles: true }),
        );
    });
    await expect(options).toHaveText(['PNG 图片']);
    await format.press('Control+a');
    await format.dispatchEvent('compositionstart');
    await page.keyboard.insertText('表格');
    await composeKey(format, 'Enter');
    await expect(preview.locator('output')).toHaveCount(0);
    await composeKey(format, 'Escape');
    await expect(format).toHaveAttribute('aria-expanded', 'true');
    await format.dispatchEvent('compositionend', { data: '表格' });
    await expect(format).toHaveValue('表格');
    await expect(options).toHaveText(['CSV 表格']);
    await format.press('Enter');
    await expect(preview.locator('output')).toContainText('report.csv');
    await format.press('ArrowDown');
    await expect(options).toHaveCount(3);
    await format.fill('UnknownFormat'.repeat(8));
    const empty = page.locator('.ant-select-item-empty:visible');
    await expect(empty).toContainText('请试试 PDF、CSV 或 PNG');
    expect(await empty.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    await format.press('Escape');
    await expect(empty).toBeHidden();
    await expect(options).toHaveCount(0);
    await expect(format).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await expect(demo.locator('output')).toContainText('report.csv');
});

for (const [path, scenario] of [
    ['tree-select', 'tree-select-folder-demo'],
    ['date-picker', 'date-picker-booking-demo'],
    ['date-picker', 'date-picker-week-demo'],
]) {
    test(`全屏中的 ${scenario} 按 Esc 先收起面板，保留预览和键盘焦点`, async ({ page }) => {
        await page.goto(`${LIBRARY}/${path}`);
        const open = page.locator(`#${scenario}`).getByRole('button', { name: /全屏预览/ });
        await open.click();
        const preview = page.getByRole('dialog');
        const field = preview.locator('input').first();
        const dropdown = page.locator(
            path === 'tree-select' ? '.ant-select-dropdown:visible' : '.ant-picker-dropdown:visible',
        );
        if (path === 'tree-select') {
            await field.press('ArrowDown');
        } else {
            await field.click();
        }
        await expect(dropdown).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(dropdown).toHaveCount(0);
        await expect(field).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(open).toBeFocused();
        await expect(preview).toBeHidden();
    });
}

test('全屏中按 Esc 先收起悬停或焦点提示，再退出预览', async ({ page }) => {
    await page.goto(`${LIBRARY}/tooltip`);
    for (const [id, name] of [
        ['tooltip-pin-demo', '置顶周报'],
        ['tooltip-disabled-demo', '提交报销单'],
    ]) {
        const open = page.locator(`#${id}`).getByRole('button', { name: /全屏预览/ });
        await open.click();
        const preview = page.getByRole('dialog');
        const trigger = preview.getByLabel(name, { exact: true });
        const hint = page.getByRole('tooltip');
        await trigger.hover();
        await expect(hint).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(hint).toBeHidden();
        await expect(preview.locator('.ant-modal-title :focus')).toHaveCount(1);
        await page.mouse.move(0, 0);
        await trigger.focus();
        await expect(hint).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(hint).toBeHidden();
        await expect(trigger).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(open).toBeFocused();
    }
});

test('全屏中嵌套弹窗按层关闭，历史切页释放遮罩并保留示例状态', async ({ page }) => {
    await page.goto(`${LIBRARY}/button`);
    await page.locator('.library-nav a[href="/dialog"]').click();
    const demo = page.locator('#dialog-nested-demo');
    await expect(demo.getByRole('button', { name: '阅读偏好' })).toBeVisible();
    const overflow = await page.evaluate(() => document.body.style.overflow);
    await demo.getByRole('button', { name: /全屏预览/ }).click();
    const preview = page.locator('.prism-example-fullscreen');
    const trigger = preview.getByRole('button', { name: '阅读偏好' });
    await trigger.press('Enter');
    const preferences = page.getByRole('dialog', { name: '阅读偏好' });
    await preferences.getByRole('switch').click();
    await preferences.getByRole('button', { name: '了解详情' }).click();
    const help = page.getByRole('dialog', { name: '离线阅读' });
    await expect(help.getByRole('button', { name: '知道了' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(help).toBeHidden();
    await expect(preferences.getByRole('button', { name: '了解详情' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.press('Enter');
    await expect(preferences).toBeVisible();
    await page.goBack();
    await expect(page.locator('#button-demo')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.ant-modal-mask:visible')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflow);
    await page.goForward();
    await expect(demo.locator('output')).toHaveText('已启用离线副本');
    await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const [path, scenario, triggerName, fieldName, discardName] of [
    ['dialog', 'dialog-guard-demo', '写便签', '便签内容', '丢弃'],
    ['drawer', 'drawer-guard-demo', '撰写备注', '备注', '放弃备注'],
]) {
    test(`全屏 ${path} 拦截 Esc 并在继续编辑或丢弃后逐层回焦`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`${LIBRARY}/alert`);
        const picker = page.getByRole('navigation', { name: '组件导航' }).getByRole('combobox');
        await picker.fill(path);
        await page
            .locator('.ant-select-dropdown:visible .ant-select-item-option')
            .getByText(path === 'dialog' ? '对话框' : '抽屉', { exact: true })
            .click();
        await expect(page).toHaveURL(`${LIBRARY}/${path}`);
        const overflow = await page.evaluate(() => document.body.style.overflow);
        const open = page.locator(`#${scenario}`).getByRole('button', { name: /全屏预览/ });
        await open.click();
        const preview = page.locator('.prism-example-fullscreen');
        const trigger = preview.getByRole('button', { name: triggerName });
        const layer = page.locator(
            path === 'dialog' ? '.ant-modal-wrap:visible:not(.prism-example-fullscreen)' : '.ant-drawer-open',
        );
        await trigger.press('Enter');
        const field = page.getByRole('textbox', { name: fieldName, exact: true });
        await expect(field).toBeFocused();
        await field.fill('draft');
        const keep = page.getByRole('button', { name: '继续编辑' });
        for (const close of [
            () => field.press('Escape'),
            () => layer.getByRole('button', { name: /关\s*闭/, exact: true }).click(),
            () => layer.getByRole('button', { name: 'Close', exact: true }).click(),
        ]) {
            await close();
            await expect(keep).toBeFocused();
            await expect(preview).toBeVisible();
            await keep.press('Enter');
            await expect(field).toBeFocused();
            await expect(field).toHaveValue('draft');
        }
        await field.press('Escape');
        await page.getByRole('button', { name: discardName, exact: true }).press('Enter');
        await expect(trigger).toBeFocused();
        await trigger.press('Enter');
        await expect(field).toBeFocused();
        await expect(field).toHaveValue('');
        await field.press('Escape');
        await expect(trigger).toBeFocused();
        await trigger.press('Escape');
        await expect(open).toBeFocused();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

        await page.locator(`#${scenario}`).getByRole('button', { name: triggerName }).click();
        await field.fill('click the mask');
        await page
            .locator(path === 'dialog' ? '.ant-modal-wrap:visible' : '.ant-drawer-open .ant-drawer-mask')
            .click({ position: { x: 2, y: 2 } });
        await expect(keep).toBeFocused();
        await keep.press('Enter');
        await expect(field).toHaveValue('click the mask');
        await field.fill('');
        await field.press('Escape');
        await expect(field).toBeHidden();

        await open.click();
        await trigger.press('Enter');
        await field.fill('leave this page');
        await page.goBack();
        await expect(page.locator('#alert-demo')).toBeVisible();
        await expect(page.locator('.ant-modal-mask:visible, .ant-drawer-mask:visible')).toHaveCount(0);
        await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe(overflow);
        await page.goForward();
        await expect(page.locator('.prism-example-fullscreen:visible, .ant-drawer-open')).toHaveCount(0);
        await page.locator(`#${scenario}`).getByRole('button', { name: triggerName }).press('Enter');
        await expect(field).toHaveValue('');
    });
}

test('预约跨过闰日午夜后清除原值并刷新可选端点', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2028, 1, 28, 23, 59));
    await page.goto(`${LIBRARY}/date-picker`);
    const demo = page.locator('#date-picker-booking-demo');
    const appointment = demo.getByRole('textbox', { name: '预约日期' });
    const panel = page.locator('.ant-picker-dropdown:visible');
    await appointment.click();
    await panel.locator('[title="2028-02-28"] .ant-picker-cell-inner').click();
    await expect(appointment).toHaveValue('2028-02-28');
    await page.clock.setFixedTime(new Date(2028, 1, 29, 0, 1));
    await appointment.click();
    await expect(appointment).toHaveValue('');
    await expect(demo.getByRole('status').filter({ hasText: '原预约日期已不可用' })).toBeVisible();
    await expect(demo.locator('output')).toContainText('2028-02-29 – 2028-03-13');
    await expect(panel.locator('[title="2028-02-28"]')).toHaveClass(/ant-picker-cell-disabled/);
    await panel.locator('[title="2028-02-29"] .ant-picker-cell-inner').click();
    await expect(appointment).toHaveValue('2028-02-29');
    await appointment.click();
    await panel.locator('.ant-picker-header-next-btn').click();
    await expect(panel.locator('[title="2028-03-14"]')).toHaveClass(/ant-picker-cell-disabled/);
    await panel.locator('[title="2028-03-13"] .ant-picker-cell-inner').click();
    await expect(appointment).toHaveValue('2028-03-13');
    await page.locator('.library-nav a[href="/select"]').click();
    await expect(page).toHaveURL(/\/select$/);
    await page.clock.setFixedTime(new Date(2028, 2, 14, 0, 1));
    await page.goBack();
    await expect(appointment).toHaveValue('');
    await expect(demo.locator('output')).toContainText('2028-03-14 – 2028-03-27');
});

for (const host of [false, true]) {
    for (const english of [false, true]) {
        test(`双端主流程和预览 · ${host ? '宿主' : '独立站'} · ${english ? '英文深色 18px' : '中文浅色 14px'}`, async ({
            page,
            context,
        }) => {
            const viewport = english ? { width: 390, height: 844 } : { width: 1440, height: 960 };
            await page.setViewportSize(viewport);
            await context.addInitScript(
                ({ english }) => {
                    localStorage.setItem('prism:locale', english ? 'en' : 'zh-CN');
                    localStorage.setItem('mortal:mode', english ? 'dark' : 'light');
                    localStorage.setItem('prism:font-size', english ? '18' : '14');
                },
                { english },
            );
            const root = host ? '/library' : LIBRARY;
            await page.goto(`${root}/form`);
            if (host) {
                await page.getByRole('button', { name: english ? 'Fill in' : '一键填入' }).click();
                await page
                    .locator('form')
                    .getByRole('button', { name: english ? 'Sign in' : '登录', exact: true })
                    .click();
            }
            await expect(page.locator('html')).toHaveAttribute('data-prism-mode', english ? 'dark' : 'light');
            expect(await page.locator('html').evaluate((el) => el.style.getPropertyValue('--m-font-base'))).toBe(
                english ? '1.125rem' : '0.875rem',
            );

            /** 检查全屏中的原状态和独立预览的初始状态，并在同一视口核对溢出。 */
            async function checkPreviews(
                path: string,
                scenario: string,
                checkCurrent: (sample: Locator) => Promise<void>,
                checkInitial: (sample: Locator) => Promise<void>,
            ) {
                const section = page.locator(`#${scenario}`);
                const open = section.getByRole('button', { name: /Full-screen preview|全屏预览/ });
                const preview = page.locator('.prism-example-fullscreen');
                await open.press('Enter');
                await checkCurrent(preview);
                expect(await preview.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(viewport.width);
                await page.keyboard.press('Escape');
                await expect(preview).toBeHidden();
                await expect(open).toBeFocused();

                const [standalone] = await Promise.all([
                    page.waitForEvent('popup', { timeout: 10_000 }),
                    section.getByRole('link', { name: /standalone preview|独立预览/i }).press('Enter'),
                ]);
                await standalone.setViewportSize(viewport);
                await expect(standalone).toHaveURL(`${LIBRARY}/${path}?preview=${scenario}`);
                await expect(standalone.locator('html')).toHaveAttribute('data-prism-mode', english ? 'dark' : 'light');
                await expect(standalone.locator('.scenario')).toHaveCount(1);
                await checkInitial(standalone.locator(`#${scenario}`));
                expect(await standalone.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
                    viewport.width,
                );
                await standalone.close();
                expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(viewport.width);
            }

            const form = page.locator('#form-linked-demo');
            await expect(form.getByRole('combobox', { name: english ? 'City' : '城市' })).toBeEnabled();
            await form.getByRole('button', { name: english ? 'Confirm delivery' : '确认交付' }).press('Enter');
            const confirmation = english ? 'Delivery confirmed' : '交付方式已确认';
            await expect(form.locator('output')).toHaveText(confirmation);
            await checkPreviews(
                'form',
                'form-linked-demo',
                (sample) => expect(sample.locator('output')).toHaveText(confirmation),
                async (sample) => {
                    await expect(sample.locator('.ant-select-selection-item').last()).toHaveText(
                        english ? 'Shanghai' : '上海',
                    );
                    await expect(sample.locator('output')).toHaveCount(0);
                },
            );
            await expect(form.locator('output')).toHaveText(confirmation);

            await page.goto(`${root}/data-grid`);
            const grid = page.locator('#data-grid-edit-demo');
            const mode = grid.getByRole('combobox', { name: english ? 'Edit mode' : '编辑模式' });
            await mode.press('ArrowDown');
            await page
                .locator('.ant-select-dropdown:visible .ant-select-item-option')
                .getByText(english ? 'Row' : '行内', { exact: true })
                .click();
            await checkPreviews(
                'data-grid',
                'data-grid-edit-demo',
                (sample) => expect(sample.locator('.ant-select-selection-item')).toHaveText(english ? 'Row' : '行内'),
                (sample) => expect(sample.locator('.ant-select-selection-item')).toHaveText(english ? 'Batch' : '批量'),
            );
            await expect(grid.locator('.ant-select-selection-item')).toHaveText(english ? 'Row' : '行内');

            await page.goto(`${root}/paged-query`);
            const selection = page.locator('#paged-query-selection-demo');
            const selected = english ? 'Selected IDs' : '已选编号';
            const first = selection.locator('tbody').getByRole('checkbox').first();
            await first.check();
            await expect(selection.locator('output')).toHaveText(`${selected} · 0`);
            await selection.getByRole('button', { name: english ? 'Switch to archive' : '切换到归档' }).press('Enter');
            await expect(selection.locator('tbody')).toContainText('ARC-0');
            await expect(selection.locator('output')).toHaveText(`${selected} · —`);
            await checkPreviews(
                'paged-query',
                'paged-query-selection-demo',
                (sample) => expect(sample.locator('tbody')).toContainText('ARC-0'),
                (sample) => expect(sample.locator('tbody')).toContainText('CUR-0'),
            );

            await page.goto(`${root}/tree`);
            const tree = page.locator('#tree-search-demo');
            await tree.getByRole('searchbox').fill(english ? '包装区' : 'Packing');
            await expect(tree.getByText(english ? 'Packing' : '包装区', { exact: true })).toHaveCount(2);
            await tree.getByRole('textbox').press('ArrowRight');
            await page.keyboard.press('Enter');
            await checkPreviews(
                'tree',
                'tree-search-demo',
                (sample) => expect(sample.locator('output')).toContainText('["east","packing"]'),
                (sample) => expect(sample.getByRole('searchbox')).toHaveValue(''),
            );
            await expect(tree.locator('output')).toContainText('["east","packing"]');

            for (const [path, trigger, editor, panel] of [
                ['dialog', english ? 'Write a note' : '写便签', english ? 'Note' : '便签内容', '.ant-modal'],
                ['drawer', english ? 'Write a note' : '撰写备注', english ? 'Notes' : '备注', '.ant-drawer-content'],
            ]) {
                await page.goto(`${root}/${path}`);
                const fieldName = { name: editor, exact: true };
                await checkPreviews(
                    path,
                    `${path}-guard-demo`,
                    async (sample) => {
                        const button = sample.getByRole('button', { name: trigger });
                        await button.press('Enter');
                        const text = page.getByRole('textbox', fieldName);
                        await expect(text).toBeFocused();
                        await text.fill('draft');
                        await text.press('Escape');
                        const keep = page.getByRole('button', { name: english ? 'Keep editing' : '继续编辑' });
                        await expect(keep).toBeFocused();
                        const layer = page.locator(`${panel}:visible`).filter({ has: keep });
                        expect(await layer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
                        await keep.press('Enter');
                        await expect(text).toBeFocused();
                        await expect(text).toHaveValue('draft');
                        await text.fill('');
                        await text.press('Escape');
                        await expect(button).toBeFocused();
                    },
                    async (sample) => {
                        await sample.getByRole('button', { name: trigger }).press('Enter');
                        await expect(sample.page().getByRole('textbox', fieldName)).toHaveValue('');
                    },
                );
            }

            await page.clock.setSystemTime(new Date(2028, 1, 29, 12));
            await page.goto(`${root}/date-picker`);
            const booking = page.locator('#date-picker-booking-demo');
            const date = booking.getByRole('textbox', { name: english ? 'Appointment date' : '预约日期' });
            await date.press('Enter');
            await page.locator('.ant-picker-dropdown:visible [title="2028-02-29"] .ant-picker-cell-inner').click();
            await expect(booking.locator('output')).toContainText('2028-02-29 – 2028-03-13');
            await checkPreviews(
                'date-picker',
                'date-picker-booking-demo',
                (sample) => expect(sample.getByRole('textbox')).toHaveValue('2028-02-29'),
                (sample) => expect(sample.getByRole('textbox')).toHaveValue(''),
            );
            await expect(date).toHaveValue('2028-02-29');
        });
    }
}

test('独立预览只加载本页登记示例，拒绝跨组件场景并支持返回详情', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.pathname.endsWith('-demo.vue') && !url.searchParams.has('vue')) {
            requested.push(url.pathname.split('/').pop()! + (url.searchParams.has('raw') ? '?raw' : ''));
        }
    });
    await page.goto(`${LIBRARY}/input?preview=button-demo`);
    await expect(page.getByRole('alert')).toHaveText('当前组件没有这个示例。');
    await expect(page.locator('.scenario')).toHaveCount(0);
    expect(requested).toEqual([]);
    await page.goto(`${LIBRARY}/input?preview=input-demo`);
    await expect(page.getByRole('searchbox')).toHaveValue('Prism');
    await expect(page.locator('.scenario')).toHaveCount(1);
    await expect(page.locator('.library-nav, .example-outline, #api')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /独立预览/ })).toHaveCount(0);
    expect(requested).toEqual(['input-demo.vue']);
    await page.getByRole('button', { name: '查看源码' }).click();
    await expect(page.locator('pre code')).toContainText('handleSearch');
    expect(requested).toEqual(['input-demo.vue', 'input-demo.vue?raw']);
    await page.getByRole('link', { name: '返回组件详情' }).click();
    await expect(page).toHaveURL(`${LIBRARY}/input`);
    await expect(page.locator('.scenario')).toHaveCount(4);
    await expect(page.locator('#api')).toBeVisible();
});

test('英文深色大字号下目录、全屏和源码适配 320px 窄屏', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
        localStorage.setItem('prism:locale', 'en');
        localStorage.setItem('prism:font-size', '18');
    });
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`${LIBRARY}/input`);
    await expect(page.locator('html')).toHaveAttribute('data-prism-mode', 'dark');
    const outline = page.getByRole('navigation', { name: 'Live examples' });
    await expect(outline).toHaveCSS('position', 'static');
    await outline.getByRole('button', { name: 'Search projects on Enter' }).click();
    const demo = page.locator('#input-demo');
    await expect(demo).toBeFocused();
    const lines = await page.locator('.scenario h2 > span').evaluateAll((numbers) =>
        numbers.map((number) => {
            const range = document.createRange();
            range.selectNodeContents(number);
            return range.getClientRects().length;
        }),
    );
    expect(lines.every((count) => count === 1)).toBe(true);
    await demo.getByRole('button', { name: 'View source' }).click();
    await expect(demo.locator('pre')).toContainText('handleSearch');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await demo.getByRole('button', { name: /Full-screen preview/ }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('searchbox')).toHaveValue('Prism');
    await expect(dialog).toHaveCSS('height', '568px');
    expect(await dialog.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(320);
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(demo.getByRole('button', { name: /Full-screen preview/ })).toBeFocused();
});
