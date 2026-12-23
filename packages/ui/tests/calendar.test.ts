import assert from 'node:assert/strict';
import test from 'node:test';
import { dateLimits } from '@prism/utils';
import { pickDate } from '../src/core/calendar';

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
