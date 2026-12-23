import assert from 'node:assert/strict';
import test from 'node:test';
import { pageWindow, parseNumber, stepNumber } from '../src/core/numbers';

test('数值确认区分清空、零和非法草稿，不提交非有限值或越界值', () => {
    const bounds = { min: 0, max: 2, precision: 2 };
    assert.equal(parseNumber('', bounds), null);
    assert.equal(parseNumber('0.', bounds), 0);
    assert.equal(parseNumber('.127', bounds), 0.13);
    for (const raw of ['-', '.', '2.1', '-1', '1 2', '1e2', 'NaN', '9'.repeat(340)]) {
        assert.equal(parseNumber(raw, bounds), undefined);
    }
});

test('小数步进避免累计误差，触及上界和下界时停在边界', () => {
    assert.equal(stepNumber(0.1, 1, { step: 0.2 }), 0.3);
    assert.equal(stepNumber(0.3, -1, { step: 0.1 }), 0.2);
    assert.equal(stepNumber(8, 1, { step: 3, max: 10 }), 10);
    assert.equal(stepNumber(null, -1, { min: 0 }), 0);
});

test('分页窗口随总数收缩，空集合保持第一页，大集合只创建可见按钮', () => {
    assert.deepEqual(pageWindow(10, 81, 10), { current: 9, count: 9, pages: [5, 6, 7, 8, 9] });
    assert.deepEqual(pageWindow(9, 0, 10), { current: 1, count: 0, pages: [] });
    assert.deepEqual(pageWindow(150, 1e9, 20).pages, [148, 149, 150, 151, 152]);
});
