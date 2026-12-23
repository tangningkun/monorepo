import assert from 'node:assert/strict';
import test from 'node:test';
import { filterOptions } from '@prism/utils';

const options = [
    { value: 0, label: '产品设计', labelEn: 'Product Design' },
    { value: 'T-15', label: '产品开发', labelEn: 'Development', disabled: true },
    { value: '0', label: '测试' },
];

test('下拉搜索支持中英文片段、大小写和业务键，并保留禁用状态及原始键类型', () => {
    assert.deepEqual(filterOptions(options, ' 产品 '), options.slice(0, 2));
    assert.deepEqual(filterOptions(options, 'dESiGn'), [options[0]]);
    const disabled = filterOptions(options, 't-15');
    assert.deepEqual(disabled, [options[1]]);
    assert.equal(disabled[0]?.disabled, true);
    assert.deepEqual(
        filterOptions(options, '0').map(({ value }) => value),
        [0, '0'],
    );
    assert.deepEqual(filterOptions(options, 'unknown'), []);
    assert.equal(filterOptions(options, '  '), options);
});
