import assert from 'node:assert/strict';
import test from 'node:test';
import { createForm } from '../src/form/core/form';
import { matchFieldPath } from '../src/form/core/path';
import { fieldFor } from '../src/form/core/types';
import type { Option } from '../src/core/types';

/** 由用例按需完成或拒绝请求，模拟校验和保存结果乱序返回。 */
function deferred<T>() {
    let resolve!: (result: T) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((yes, no) => {
        resolve = yes;
        reject = no;
    });
    return { promise, resolve, reject };
}
const base = { title: '', done: false, priority: 0 };
const field = fieldFor<typeof base>();
const title = field({ path: 'title', label: 'Title', editor: { kind: 'input' }, rules: [{ required: true }] });

test('外部错误匹配已注册的完整嵌套路径，无法识别和有歧义的字段留给摘要', () => {
    const fields = [{ path: 'email' }, { path: ['rows', 0, 'email'] }] as const;
    assert.deepEqual(matchFieldPath('Input.Rows[0].Email', fields, ['input']), ['rows', 0, 'email']);
    assert.equal(matchFieldPath('Changes.EMAIL', fields, ['changes']), 'email');
    assert.equal(matchFieldPath('Rows[1].Email', fields), undefined);
    assert.equal(matchFieldPath('UserEmail', fields), undefined);
    assert.equal(matchFieldPath('Rows[0].Email', [...fields, { path: 'rows.0.email' }]), undefined);
    const nested = [...fields, { path: ['changes', 'email'] }] as const;
    assert.deepEqual(matchFieldPath('Changes.Email', nested, ['changes']), ['changes', 'email']);
    assert.equal(matchFieldPath('$.Changes.Email', nested, ['$.changes', '$']), undefined);
});

test('注册表区分点号和嵌套字段，拒绝重复、非法路径与循环依赖', () => {
    const f = createForm({ 'a.b': 'literal', a: { b: 'nested' }, rows: [{ n: 1 }] });
    f.register({ path: 'a.b', label: 'A' });
    f.register({ path: ['a', 'b'], label: 'B' });
    f.register({ path: ['rows', 0, 'n'], label: 'C' });
    const original = f.model;
    f.change(['a', 'b'], 'new');
    assert.equal(f.model['a.b'], 'literal');
    assert.equal(original.a.b, 'nested');
    assert.equal(f.model.rows, original.rows);
    assert.throws(() => f.register({ path: ['a.b'], label: 'D' }), /a.b/);
    assert.throws(() => f.register({ path: ['rows', 2, 'n'], label: 'D' }), /rows/);
    assert.throws(() => f.register({ path: ['a', '__proto__'], label: 'D' }), /__proto__/);
    const g = createForm(base);
    g.register({ ...title, dependsOn: ['priority'] });
    assert.throws(() => g.register({ path: 'priority', label: 'Priority', dependsOn: ['title'] }), /priority|title/);
});

test('必填保留 false 与 0，提交快照分离活动和脏字段，重置基线独立', async () => {
    const f = createForm({ ...base, items: [] as string[] });
    for (const path of ['title', 'priority', 'done', 'items'] as const) {
        f.register({ path, label: path, rules: [{ required: true }] });
    }
    f.change('title', '   ');
    assert.deepEqual(
        (await f.validate()).map((i) => i.path),
        ['title', 'items'],
    );
    f.change('items', ['one']);
    f.change('title', 'ok');
    assert.deepEqual(f.payload().dirtyPaths, ['title', 'items']);
    const snapshot = f.payload();
    f.replace({ ...f.model, title: 'outside' });
    assert.equal(snapshot.model.title, 'ok');
    f.reset();
    assert.equal(f.model.title, '');
    f.reset({ ...base, title: 'new', items: ['two'] });
    f.change('title', 'next');
    f.cancel();
    assert.equal(f.model.title, 'new');
    assert.deepEqual(f.payload().dirtyPaths, []);
});

test('异步校验按字段隔离，隐藏时清错、保留原值并排除只读及禁用项', async () => {
    const old = deferred<true | string>();
    let signal: AbortSignal | undefined;
    const f = createForm({ ...base, title: 'old' });
    f.register({
        ...title,
        visible: (m) => !m.done,
        rules: [
            {
                validate: (value, _, s) => {
                    if (value === 'old') {
                        signal = s;
                        return old.promise;
                    }
                    return true;
                },
            },
        ],
    });
    f.register({ path: 'done', label: 'Done' });
    f.register({ path: 'priority', label: 'Priority', readonly: true });
    const pending = f.validate();
    f.change('title', 'new');
    await f.validate();
    old.resolve('stale');
    await pending;
    assert.ok(signal?.aborted);
    assert.deepEqual(f.errors(), []);
    f.setErrors([{ path: 'title', message: 'duplicate' }]);
    f.change('done', true);
    assert.equal(f.model.title, 'new');
    assert.deepEqual(f.errors(), []);
    assert.deepEqual(f.payload().activePaths, ['done']);
});

test('依赖选项仅最后一次生效，失败保留值，重试确认无效才清空', async () => {
    const lookups = Array.from({ length: 4 }, () => deferred<readonly Option[]>());
    let n = 0;
    const f = createForm({ region: 1, city: 2 as number | null });
    f.register({ path: 'region', label: 'Region' });
    f.register({ path: 'city', label: 'City', dependsOn: ['region'], loadOptions: () => lookups[n++].promise });
    f.change('region', 2);
    lookups[1].resolve([{ value: 2, label: 'two' }]);
    await lookups[1].promise;
    lookups[0].resolve([]);
    await lookups[0].promise;
    assert.equal(f.model.city, 2);
    f.change('region', 3);
    lookups[2].reject();
    await lookups[2].promise.catch(() => {});
    assert.equal(f.model.city, 2);
    assert.equal((await f.validate()).length, 1);
    const retry = f.retry('city');
    await f.retry('city');
    assert.equal(n, 4);
    lookups[3].resolve([]);
    await retry;
    assert.equal(f.model.city, null);
});

test('保存防重、规范化回填，失败保留输入，取消后忽略迟到结果', async () => {
    const f = createForm({ ...base, title: ' new ' });
    f.register(title);
    let calls = 0;
    /** 记录实际保存次数，用于区分重复提交和独立提交。 */
    const save = async () => {
        calls++;
        return { ...base, title: 'new' };
    };
    await Promise.all([f.submit(save), f.submit(save)]);
    assert.equal(calls, 1);
    assert.equal(f.model.title, 'new');
    f.change('title', 'retry');
    await f.submit(async () => {
        throw new Error('fail');
    });
    assert.equal(f.model.title, 'retry');
    const late = deferred<typeof base>();
    const started = deferred<AbortSignal>();
    const pending = f.submit((_, signal) => {
        started.resolve(signal);
        return late.promise;
    });
    const signal = await started.promise;
    f.cancel();
    assert.ok(signal.aborted);
    late.resolve({ ...base, title: 'late' });
    await pending;
    assert.equal(f.model.title, 'new');
});

test('校验期间换值取消本次提交，通知模式不触发保存成功', async () => {
    const pending = deferred<true>();
    let submitted = 0;
    let saved = 0;
    const f = createForm(base, { submit: () => submitted++, success: () => saved++ });
    f.register({ ...title, rules: [{ validate: () => pending.promise }] });
    const first = f.submit();
    f.change('title', 'updated');
    pending.resolve(true);
    await first;
    assert.equal(submitted, 0);
    await f.submit();
    assert.equal(submitted, 1);
    assert.equal(saved, 0);
});

test('配置与插槽共享提交协议，服务端字段错误和未知路径分别回显', async () => {
    const configured = createForm(base);
    const slotted = createForm(base);
    configured.register(title);
    slotted.register({ path: 'title', label: 'Title', rules: title.rules });
    for (const form of [configured, slotted]) {
        form.register({ path: 'done', label: 'Done' });
        form.register({ path: 'priority', label: 'Priority', disabled: true });
        form.change('title', 'Draft');
        form.change('priority', 5);
        assert.equal(form.model.priority, 0);
        assert.deepEqual(form.payload().activePaths, ['title', 'done']);
        form.setErrors([
            { path: 'title', message: 'duplicate', code: 'duplicate' },
            { path: 'priority', message: 'unavailable' },
            { message: 'retry' },
        ]);
        assert.equal(form.getState('title').issues[0].code, 'duplicate');
        assert.deepEqual(
            form.summary.map((item) => item.message),
            ['unavailable', 'retry'],
        );
        form.clearErrors(['title']);
        assert.equal(form.errors().length, 2);
        form.clearErrors();
        assert.deepEqual(form.errors(), []);
    }
    assert.deepEqual(configured.payload(), slotted.payload());
});

test('校验顺序、触发器与未提交的数字草稿，错误时不保存旧值', async () => {
    let requests = 0;
    let saves = 0;
    let invalid = true;
    const form = createForm(base, { submit: () => saves++ });
    form.register({
        ...title,
        rules: [
            { required: true },
            { trigger: 'change', validate: (value) => value.length > 1 || 'too short' },
            {
                validate: async () => {
                    requests++;
                    return true as const;
                },
            },
        ],
    });
    form.register({ path: 'priority', label: 'Priority' }, () => (invalid ? 'invalid draft' : undefined));
    await form.submit();
    assert.equal(requests, 0);
    form.change('title', 'x');
    await form.submit();
    assert.equal(requests, 0);
    form.change('title', 'ok');
    await form.submit();
    assert.equal(requests, 1);
    assert.equal(saves, 0);
    assert.equal(form.getState('priority').issues[0].code, 'draft');
    invalid = false;
    await form.submit();
    assert.equal(saves, 1);
});

test('停用或注销后忽略迟到的选项和错误，保存成功不会触发取消', async () => {
    const options = deferred<readonly Option[]>();
    const check = deferred<true | string>();
    const form = createForm({ ...base, title: 'value' });
    const release = form.register({ ...title, rules: [{ validate: () => check.promise }] });
    form.register({ path: 'priority', label: 'Priority', loadOptions: () => options.promise });
    const pending = form.validate(['title']);
    release();
    form.suspend();
    options.resolve([]);
    check.resolve('stale');
    await pending;
    assert.deepEqual(form.errors(), []);
    assert.equal(form.model.priority, 0);
    const f = createForm({ ...base, title: 'old' });
    f.register(title);
    let aborted = false;
    await f.submit(async ({ model }, signal) => {
        signal.addEventListener('abort', () => {
            aborted = true;
        });
        return { ...model, title: 'saved' };
    });
    assert.equal(aborted, false);
    assert.deepEqual(f.payload().dirtyPaths, []);
});

test('校验期间新增字段会取消本次提交，新字段必须参与下一次校验', async () => {
    const check = deferred<true>();
    let signal: AbortSignal | undefined;
    let saves = 0;
    const form = createForm({ title: 'Task', note: '' });
    form.register({
        path: 'title',
        label: 'Title',
        rules: [{ validate: (_, __, current) => ((signal = current), check.promise) }],
    });
    const pending = form.submit(async ({ model }) => {
        saves++;
        return { ...model };
    });
    form.register({ path: 'note', label: 'Note', rules: [{ required: true }] });
    assert.ok(signal?.aborted);
    check.resolve(true);
    await pending;
    assert.equal(saves, 0);
    assert.deepEqual(
        (await form.validate()).map((issue) => issue.path),
        ['note'],
    );
});

test('动态替换规则中止旧校验，迟到的错误不能覆盖新规则结果', async () => {
    const old = deferred<true | string>();
    let signal: AbortSignal | undefined;
    const form = createForm({ title: 'Task' });
    form.register({
        path: 'title',
        label: 'Title',
        rules: [{ validate: (_, __, current) => ((signal = current), old.promise) }],
    });
    const pending = form.validate();
    form.configure({ path: 'title', label: 'Title', rules: [{ validate: () => true }] });
    assert.ok(signal?.aborted);
    assert.deepEqual(await form.validate(), []);
    old.resolve('obsolete rule');
    await pending;
    assert.deepEqual(form.errors(), []);
});

test('移除选项加载器会取消旧请求，旧结果不能清空当前值或阻塞提交', async () => {
    const old = deferred<readonly Option[]>();
    let signal: AbortSignal | undefined;
    const form = createForm({ city: 2 as number | null });
    form.register({
        path: 'city',
        label: 'City',
        loadOptions: (_, current) => ((signal = current), old.promise),
    });
    form.configure({ path: 'city', label: 'City', rules: [{ required: true }] });
    assert.ok(signal?.aborted);
    assert.equal(form.getState('city').loading, false);
    old.resolve([]);
    await old.promise;
    assert.equal(form.model.city, 2);
    assert.deepEqual(await form.validate(), []);
});
