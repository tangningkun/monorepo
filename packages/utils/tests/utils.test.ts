import assert from 'node:assert/strict';
import test from 'node:test';
import { downloadText } from '@prism/utils/download';
import {
    buildTree,
    createSearchMatcher,
    flattenTree,
    formatCurrency,
    formatNumber,
    formatToDate,
    groupBy,
    uniqBy,
} from '@prism/utils';

test('搜索条件复用时区分零、空值和词间空白', () => {
    const matches = createSearchMatcher(' A  0 ');
    assert.equal(matches('a  01'), true);
    assert.equal(matches('a 01'), false);
    assert.equal(createSearchMatcher('0')(0), true);
    assert.equal(createSearchMatcher('null')(null), false);
    assert.equal(createSearchMatcher(' ')(undefined), true);
});

test('分组和去重保留键类型，树支持子项先出现、零值父键和孤立项', () => {
    const items = [
        { id: 1, parent: 0 },
        { id: '0', parent: 9 },
        { id: 0, parent: null },
        { id: 2, parent: 0 },
    ];
    const roots = buildTree(
        items,
        (item) => item.id,
        (item) => item.parent,
    );
    assert.deepEqual(
        flattenTree(roots).map((item) => item.id),
        ['0', 0, 1, 2],
    );
    assert.deepEqual(groupBy(items, (item) => item.parent).get(0), [items[0], items[3]]);
    assert.deepEqual(
        uniqBy(items, (item) => item.parent),
        items.slice(0, 3),
    );
    assert.ok(!('children' in items[2]));
});

test('重复键和循环父子关系不能静默丢失记录', () => {
    assert.throws(
        () =>
            buildTree(
                [1, 1],
                (id) => id,
                () => null,
            ),
        /Duplicate/,
    );
    assert.throws(
        () =>
            buildTree(
                [0, 1, 2],
                (id) => id,
                (id) => (id ? 3 - id : null),
            ),
        /Circular/,
    );
});

test('格式化区分零和无效值，按当地日历日期及币种显示', () => {
    assert.equal(formatNumber(0), '0');
    assert.equal(formatNumber(null), '—');
    assert.equal(formatNumber(NaN), '—');
    assert.equal(formatCurrency(1234.5, 'USD', 'en-US'), '$1,234.50');
    assert.equal(formatToDate(new Date(2024, 1, 29)), '2024-02-29');
});

test('下载触发失败也延后释放临时 URL，错误仍由页面处理', async (t) => {
    const released: string[] = [];
    t.mock.method(URL, 'createObjectURL', () => 'blob:test');
    t.mock.method(URL, 'revokeObjectURL', (url: string) => released.push(url));
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
    const link = {
        download: '',
        /** 模拟浏览器拒绝下载，验证异常路径仍会释放临时资源。 */
        click() {
            throw new Error('cancelled');
        },
    };
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => link } });
    try {
        assert.throws(() => downloadText('示例', 'demo.csv'), /cancelled/);
        assert.equal(link.download, 'demo.csv');
        assert.deepEqual(released, []);
        await new Promise((resolve) => setTimeout(resolve, 0));
        assert.deepEqual(released, ['blob:test']);
    } finally {
        if (previous) {
            Object.defineProperty(globalThis, 'document', previous);
        } else {
            Reflect.deleteProperty(globalThis, 'document');
        }
    }
});
