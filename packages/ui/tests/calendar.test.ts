import assert from 'node:assert/strict';
import test from 'node:test';
import { dateLimits, isCalendarDay, localDay, monthWeeks, moveDay, pickDate } from '../core/calendar';

test('本地日期不因时区跨日，只接受真实且补零的公历日', () => {
    assert.equal(localDay(new Date(2024, 1, 29, 0, 30)), '2024-02-29');
    assert.equal(localDay(new Date(2024, 1, 29, 23, 30)), '2024-02-29');
    assert.ok(isCalendarDay('2000-02-29'));
    for (const invalid of ['1900-02-29', '2024-02-30', '2024-4-01', '2024-13-01', '2024-01-01T00:00:00Z']) {
        assert.equal(isCalendarDay(invalid), false);
    }
});

test('移日跨夏令时、年界，翻月截到月末和可选边界', () => {
    assert.equal(moveDay('2024-03-10', 1), '2024-03-11');
    assert.equal(moveDay('2024-11-03', 7), '2024-11-10');
    assert.equal(moveDay('0100-01-01', -1), '0099-12-31');
    assert.equal(moveDay('2024-01-31', 1, 'month'), '2024-02-29');
    assert.equal(moveDay('2023-03-31', -1, 'month'), '2023-02-28');
    const limits = dateLimits('2024-01-20', '2024-03-05');
    assert.equal(moveDay('2024-02-10', -1, 'month', limits), limits.min);
    assert.equal(moveDay('2024-03-02', 7, 'day', limits), limits.max);
});

test('周一开头的月历覆盖首尾跨月日期和第六周', () => {
    const weeks = monthWeeks('2024-09-15');
    assert.equal(weeks[0][0], '2024-08-26');
    assert.equal(weeks[0][6], '2024-09-01');
    assert.equal(weeks[5][0], '2024-09-30');
    assert.equal(weeks[5][1], '2024-10-01');
});

test('单日直接确认，区间只在第二个合法日期选定后按先后顺序确认', () => {
    const limits = dateLimits('2024-02-28', '2024-03-01');
    const { min, max } = limits;
    assert.deepEqual(pickDate(min, false, null, limits), { value: min });
    assert.deepEqual(pickDate(max, true, null, limits), { start: max });
    assert.deepEqual(pickDate(min, true, max, limits), { value: [min, max] });
    assert.deepEqual(pickDate(min, true, min, limits), { value: [min, min] });
    assert.equal(pickDate('2024-02-30', true, min, limits), null);
    assert.equal(pickDate('2024-03-02', true, min, limits), null);
    assert.equal(pickDate(max, true, '2024-02-27', limits), null);
});
