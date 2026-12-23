import assert from 'node:assert/strict';
import test from 'node:test';
import { accents, resolveTheme } from '../src/theme';

test('初次访问或偏好无效时使用系统明暗模式与默认主题色', () => {
    assert.deepEqual(resolveTheme(null, null, true), { mode: 'dark', accent: accents[0] });
    assert.deepEqual(resolveTheme('invalid', 'invalid', false), { mode: 'light', accent: accents[0] });
});

test('手动选择的明暗模式优先于系统设置，主题色独立恢复', () => {
    const accent = accents[1];
    assert.deepEqual(resolveTheme('light', accent.color, true), { mode: 'light', accent });
    assert.deepEqual(resolveTheme('dark', accent.color, false), { mode: 'dark', accent });
});
