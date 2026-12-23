import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from 'vue';
import { trafficKey, useTaskSession, useTraffic } from '@prism/domain/vue';

test('未装配的数据源明确报错，已注入的空结果不能回退到演示记录', () => {
    const app = createApp({});
    assert.throws(() => app.runWithContext(useTraffic), /提供流量数据/);
    assert.throws(() => app.runWithContext(useTaskSession), /提供任务会话/);
    app.provide(trafficKey, []);
    assert.deepEqual(app.runWithContext(useTraffic), []);
});
