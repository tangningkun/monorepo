import { expect, type Locator } from '@playwright/test';

/** 只统计吸顶表头和滚动条之间真正露出的行，避免把容器外框高度当作数据视口。 */
function measureWindow(element: HTMLElement | SVGElement) {
    const top = element.querySelector('thead')!.getBoundingClientRect().bottom;
    const bottom = element.getBoundingClientRect().top + element.clientTop + element.clientHeight;
    const rows = Array.from(element.querySelectorAll('tr[data-index]'), (row) => row.getBoundingClientRect());
    return {
        height: Math.round(bottom - top),
        visible: rows.filter((rect) => rect.bottom > top + 0.5 && rect.top < bottom - 0.5).length,
        rendered: rows.length,
    };
}

/** 用设备示例的真实定位表单跨窗口往返，统计数据行而不计表头与占位层。 */
export async function checkVirtualGrid(devices: Locator) {
    const viewport = devices.locator('.is-virtual');
    const records = viewport.locator('tr[data-index]');
    const selected = viewport.locator('[data-index="0"]').getByRole('checkbox');
    await expect(viewport.locator('table')).toHaveAttribute('aria-rowcount', '50001');
    await expect.poll(() => viewport.evaluate(measureWindow)).toMatchObject({ height: 600, visible: 15 });
    await expect(records.first()).toHaveCSS('height', '40px');
    await selected.check();
    const counts: number[] = [];
    for (const id of [1, 25001, 50000, 42001, 1]) {
        await devices.getByRole('spinbutton').fill(String(id));
        await devices.getByRole('button', { name: '定位' }).click();
        const row = viewport.locator(`[data-index="${id - 1}"]`);
        await expect(row).toBeFocused();
        await expect(row).toContainText(`SN-${810000 + id - 1}`);
        await expect(row.getByRole('checkbox')).toBeChecked({ checked: id === 1 });
        await expect(devices.locator('output')).toContainText('已选设备： 1');
        expect(
            await row.evaluate((element) => {
                const table = element.closest('table')!;
                const rect = element.getBoundingClientRect();
                const region = table.parentElement!;
                const bottom = region.getBoundingClientRect().top + region.clientTop + region.clientHeight;
                return rect.top >= table.tHead!.getBoundingClientRect().bottom - 1 && rect.bottom <= bottom + 1;
            }),
        ).toBe(true);
        const sample = await viewport.evaluate(measureWindow);
        expect(sample).toMatchObject({ height: 600, visible: 15 });
        counts.push(sample.rendered);
        if (id === 25001) {
            await viewport.evaluate((element) => (element.scrollTop += 19));
            await expect(viewport.locator('[data-index="25020"]')).toHaveCount(1);
            await expect(row).toBeFocused();
            const partial = await viewport.evaluate(measureWindow);
            expect(partial.visible).toBe(16);
            counts.push(partial.rendered);
        }
    }
    // 倒序后首尾互换，选中与定位仍应跟随设备键，而非窗口中的行号。
    const sort = viewport.getByRole('button', { name: /^ID/ });
    await sort.press('Enter');
    await sort.press('Enter');
    await expect(records.first()).toContainText('SN-859999');
    await expect(selected).not.toBeChecked();
    await devices.getByRole('spinbutton').press('Enter');
    await expect(records.last()).toBeFocused();
    await expect(records.last()).toContainText('SN-810000');
    await expect(records.last().getByRole('checkbox')).toBeChecked();
    counts.push(await records.count());
    // 用键盘压窄列使表头换行，数据窗口仍须容纳 15 行。
    const header = viewport.locator('thead');
    const initial = await header.evaluate((el) => el.getBoundingClientRect().height);
    const separator = viewport.getByRole('separator', { name: /温度/ });
    for (let i = 0; i < 10; i++) {
        await separator.press('ArrowLeft');
    }
    await expect.poll(() => header.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(initial);
    await expect.poll(() => viewport.evaluate(measureWindow)).toMatchObject({ height: 600, visible: 15 });
    expect(Math.max(...counts)).toBeLessThanOrEqual(26);
    return counts;
}
