import type { Option } from '../../core/types';
import type { FieldChange, FieldConfig, FieldIssue, FieldPath, SubmitAction, SubmitPayload, Trigger } from './types';
import { checkPath, fieldKey, read, write, snapshot, same } from './path';

interface Hooks<M> {
    notify?: () => void;
    update?: (model: M) => void;
    change?: (event: FieldChange<M>) => void;
    submit?: (payload: SubmitPayload<M>) => void;
    invalid?: (issues: FieldIssue<M>[]) => void;
    success?: (model: M) => void;
    failure?: (error: unknown) => void;
    message?: (code: 'required' | 'invalid' | 'loading' | 'failed') => string;
    disabled?: boolean;
    readonly?: boolean;
    validateOn?: readonly Trigger[];
}
interface Entry<M> {
    field: FieldConfig<M>;
    draftError?: () => string | undefined;
    validation?: AbortController;
    loading?: AbortController;
    options?: readonly Option[];
    failed?: boolean;
    issues: FieldIssue<M>[];
}
/** 判定必填项是否缺值，空白字符串和空数组算空，0 和 false 不算。 */
function empty(value: unknown) {
    return (
        value === null ||
        value === undefined ||
        (typeof value === 'string' && !value.trim()) ||
        (Array.isArray(value) && !value.length)
    );
}
/** 递归匹配选项值，加载新选项后用严格相等判断原选择是否仍有效。 */
function hasOption(options: readonly Option[], value: unknown): boolean {
    return options.some((item) => item.value === value || (!!item.children && hasOption(item.children, value)));
}

/** 从初始快照创建表单引擎，另传的基线仅用于重置和判断字段是否改动。 */
export function createForm<M extends object>(initial: M, hooks: Hooks<M> = {}, baseline = initial) {
    type Path = FieldPath<M>;
    type Issue = FieldIssue<M>;
    const entries = new Map<string, Entry<M>>();
    let model = snapshot(initial);
    let original = snapshot(baseline);
    let summary: Issue[] = [];
    let attempt: AbortController | undefined;
    let saving = false;
    /** 通知视图重新读取表单状态，不触发模型回写。 */
    const notify = () => hooks.notify?.();
    /** 从调用方获取校验提示，未提供文案时显示错误码。 */
    const message = (code: Parameters<NonNullable<Hooks<M>['message']>>[0]) => hooks.message?.(code) ?? code;
    /** 用指定模型计算字段可见性，未配置条件时默认显示。 */
    const visible = (field: FieldConfig<M>, values = model) => field.visible?.(values) ?? true;
    /** 合并表单和字段禁用条件，表单禁用时不再调用字段判断函数。 */
    const disabled = (field: FieldConfig<M>, values = model) =>
        !!(hooks.disabled || (typeof field.disabled === 'function' ? field.disabled(values) : field.disabled));
    /** 仅让可见、未禁用且非只读的字段参与编辑、选项加载和校验。 */
    const active = (field: FieldConfig<M>, values = model) =>
        visible(field, values) && !disabled(field, values) && !field.readonly && !hooks.readonly;
    /** 先列出表单级错误，再按字段注册顺序汇总各项错误。 */
    const errors = () => [...summary, ...Array.from(entries.values()).flatMap((e) => e.issues)];
    /** 中止本轮提交并解除保存锁，不清理字段草稿与错误。 */
    function abortAttempt() {
        attempt?.abort();
        attempt = undefined;
        saving = false;
    }
    /** 字段配置变化时取消本轮提交和所有字段校验，防止旧结果回写。 */
    function invalidateValidation() {
        abortAttempt();
        entries.forEach((entry) => entry.validation?.abort());
    }
    /** 停止单个字段的校验和选项请求，清除失败标记与错误但保留已加载的选项。 */
    function stop(entry: Entry<M>) {
        entry.validation?.abort();
        entry.loading?.abort();
        entry.loading = undefined;
        entry.failed = false;
        entry.issues = [];
    }
    /** 暂停表单时中止提交和所有字段任务，清空错误并通知视图，不重置模型。 */
    function suspend() {
        abortAttempt();
        entries.forEach(stop);
        summary = [];
        notify();
    }
    /** 注册或重配字段前检查依赖路径，无效路径或回到当前字段的依赖环会抛错。 */
    function checkDependencies(field: FieldConfig<M>) {
        const seen = new Set<string>();
        const root = fieldKey(field.path);
        /** 沿已注册字段的依赖链查找环，遇到已检查过的公共依赖时跳过。 */
        function visit(path: Path) {
            checkPath(model, path);
            const key = fieldKey(path);
            if (key === root) {
                throw new Error(`Circular dependency: ${root} → ${fieldKey(path)}`);
            }
            if (seen.has(key)) {
                return;
            }
            seen.add(key);
            entries.get(key)?.field.dependsOn?.forEach(visit);
        }
        field.dependsOn?.forEach(visit);
    }
    /** 校验并注册唯一字段路径，按需加载选项；返回的注销函数会停止字段任务并使当前校验失效。 */
    function register(field: FieldConfig<M>, draftError?: () => string | undefined) {
        const key = fieldKey(field.path);
        checkPath(model, field.path);
        if (entries.has(key)) {
            throw new Error(`Duplicate field: ${key}`);
        }
        checkDependencies(field);
        invalidateValidation();
        const entry: Entry<M> = { field: snapshot(field), issues: [], draftError };
        entries.set(key, entry);
        if (field.loadOptions && active(field)) {
            void load(entry);
        }
        notify();
        return () => {
            stop(entry);
            entries.delete(key);
            invalidateValidation();
            notify();
        };
    }
    /** 更新已注册字段的配置，按规则变化取消校验，按依赖或加载器变化重新加载选项。 */
    function configure(field: FieldConfig<M>) {
        const entry = entries.get(fieldKey(field.path));
        if (!entry) {
            return;
        }
        checkDependencies(field);
        const previous = entry.field;
        const reload =
            !active(previous) ||
            !same(previous.dependsOn, field.dependsOn) ||
            previous.loadOptions !== field.loadOptions;
        if (
            !same(previous.rules, field.rules) ||
            !same(previous.dependsOn, field.dependsOn) ||
            previous.visible !== field.visible ||
            previous.disabled !== field.disabled ||
            previous.readonly !== field.readonly ||
            previous.loadOptions !== field.loadOptions
        ) {
            invalidateValidation();
            entry.issues = [];
        }
        entry.field = snapshot(field);
        if (!active(field) || reload) {
            stop(entry);
        }
        if (!field.loadOptions) {
            entry.options = undefined;
        } else if (active(field) && reload) {
            void load(entry);
        }
        notify();
    }
    /** 读取控件值、交互状态和校验结果；保存中强制禁用，路径未注册时抛错。 */
    function getState(path: Path) {
        const entry = entries.get(fieldKey(path));
        if (!entry) {
            throw new Error(`Unknown field: ${fieldKey(path)}`);
        }
        const { field } = entry;
        return {
            value: read(model, path),
            visible: visible(field),
            disabled: disabled(field) || saving,
            readonly: !!(hooks.readonly || field.readonly),
            issues: entry.issues,
            loading: !!entry.loading,
            failed: entry.failed,
            options: entry.options,
        };
    }
    /** 用模型快照加载字段选项，忽略已取消的请求；任一已选值失效时清空整个选择。 */
    async function load(entry: Entry<M>) {
        const { field } = entry;
        if (!field.loadOptions || !active(field)) {
            return;
        }
        stop(entry);
        const controller = new AbortController();
        entry.loading = controller;
        notify();
        try {
            const options = await field.loadOptions(snapshot(model), controller.signal);
            if (controller.signal.aborted) {
                return;
            }
            entry.options = options;
            entry.loading = undefined;
            const current = read(model, field.path);
            if (!empty(current)) {
                const values = Array.isArray(current) ? current : [current];
                if (!values.every((v) => hasOption(options, v))) {
                    change(field.path, Array.isArray(current) ? [] : null);
                }
            }
        } catch {
            if (!controller.signal.aborted) {
                entry.failed = true;
            }
        } finally {
            if (!controller.signal.aborted) {
                entry.loading = undefined;
                notify();
            }
        }
    }
    /** 为指定路径重试选项加载；已有请求时不重复发起。 */
    async function retry(path: Path) {
        const entry = entries.get(fieldKey(path));
        if (entry && !entry.loading) {
            await load(entry);
        }
    }
    /** 用本次校验错误替换字段原有错误，通知视图并返回新的错误列表。 */
    function error(entry: Entry<M>, text: string, code?: string) {
        entry.issues = [{ path: entry.field.path, message: text, code }];
        notify();
        return entry.issues;
    }
    /** 按触发时机校验单个可编辑字段，只记录首个错误；提交时检查全部规则并拦截选项未就绪的字段。 */
    async function check(entry: Entry<M>, trigger: Trigger, values: M): Promise<Issue[]> {
        const { field } = entry;
        if (!active(field)) {
            return [];
        }
        entry.validation?.abort();
        const { signal } = (entry.validation = new AbortController());
        const rules =
            field.rules?.filter((rule) => {
                const when = rule.trigger ?? hooks.validateOn ?? ['blur', 'submit'];
                return trigger === 'submit' || (typeof when === 'string' ? when === trigger : when.includes(trigger));
            }) ?? [];
        if (entry.loading || entry.failed) {
            if (trigger !== 'submit') {
                return [];
            }
            const code = entry.failed ? 'failed' : 'loading';
            return error(entry, message(code), code);
        }
        const draftError = entry.draftError?.();
        if (draftError) {
            return error(entry, draftError, 'draft');
        }
        const value = read(values, field.path);
        const required = rules.find((r) => r.required);
        if (required && empty(value)) {
            return error(entry, required.message || message('required'), 'required');
        }
        for (const rule of rules) {
            if (!rule.validate) {
                continue;
            }
            try {
                const result = await rule.validate(value, values, signal);
                if (signal.aborted) {
                    return [];
                }
                if (result !== true) {
                    return error(entry, result || rule.message || message('invalid'));
                }
            } catch {
                if (signal.aborted) {
                    return [];
                }
                return error(entry, rule.message || message('invalid'), 'invalid');
            }
        }
        if (trigger === 'submit' || rules.length) {
            entry.issues = [];
            notify();
        }
        return [];
    }
    /** 用同一模型快照并行校验指定字段，省略路径时校验全部注册字段，按注册顺序返回错误。 */
    async function validate(paths?: readonly Path[], trigger: Trigger = 'submit') {
        const keys = paths?.map(fieldKey);
        const selected = Array.from(entries.values()).filter((e) => !keys || keys.includes(fieldKey(e.field.path)));
        const values = snapshot(model);
        return (await Promise.all(selected.map((e) => check(e, trigger, values)))).flat();
    }
    /** 中止目标字段的校验并清除错误；省略路径时还会清空表单级错误。 */
    function clearErrors(paths?: readonly Path[]) {
        if (!paths) {
            summary = [];
        }
        const keys = paths?.map(fieldKey);
        for (const [key, entry] of entries) {
            if (!keys || keys.includes(key)) {
                entry.validation?.abort();
                entry.issues = [];
            }
        }
        notify();
    }
    /** 用外部错误覆盖现有结果，无法关联到可编辑字段的问题归入表单级提示。 */
    function setErrors(issues: readonly Issue[]) {
        clearErrors();
        const general: Issue[] = [];
        for (const issue of issues) {
            const entry = issue.path === undefined ? undefined : entries.get(fieldKey(issue.path));
            if (entry && active(entry.field)) {
                entry.issues.push(issue);
            } else {
                general.push({ ...issue, path: undefined });
            }
        }
        summary = general;
        notify();
    }
    /** 模型变化时取消提交并刷新受影响的字段和选项，仅本地变更回写模型并按需触发变更校验。 */
    function replace(next: M, local = false) {
        if (same(next, model)) {
            return;
        }
        const previous = model;
        model = local ? next : snapshot(next);
        abortAttempt();
        summary = [];
        const changed: Path[] = [];
        for (const entry of entries.values()) {
            const { field } = entry;
            /** 比较替换前后指定路径的值，判断字段或其依赖是否发生变化。 */
            const diff = (path: Path) => !same(read(previous, path), read(model, path));
            if (!active(field)) {
                stop(entry);
                continue;
            }
            const reload = !active(field, previous) || field.dependsOn?.some(diff);
            if (reload || diff(field.path)) {
                entry.validation?.abort();
                entry.issues = [];
                if (reload && field.loadOptions) {
                    void load(entry);
                } else if (local) {
                    changed.push(field.path);
                }
            }
        }
        if (local) {
            hooks.update?.(snapshot(model));
        }
        notify();
        if (changed.length) {
            void validate(changed, 'change');
        }
    }
    /** 写入可编辑字段并通知新旧值，保存中、路径未注册或值未变化时忽略。 */
    function change(path: Path, value: unknown) {
        const entry = entries.get(fieldKey(path));
        if (!entry || !active(entry.field) || saving) {
            return;
        }
        const previous = read(model, path);
        if (same(previous, value)) {
            return;
        }
        replace(write(model, path, snapshot(value)), true);
        hooks.change?.({ path, value, previous });
    }
    /** 生成提交快照，分别列出可编辑字段和相对基线已改动的字段，后者不限于可编辑项。 */
    function payload(): SubmitPayload<M> {
        const fields = Array.from(entries.values()).map((e) => e.field);
        return {
            model: snapshot(model),
            activePaths: fields.filter((f) => active(f)).map((f) => f.path),
            dirtyPaths: fields.map((f) => f.path).filter((path) => !same(read(original, path), read(model, path))),
        };
    }
    /** 恢复表单时重新加载可编辑字段的动态选项，不等待请求完成即通知视图。 */
    function resume() {
        for (const entry of entries.values()) {
            if (entry.field.loadOptions && active(entry.field)) {
                void load(entry);
            }
        }
        notify();
    }
    /** 中止异步任务并回写基线快照，传入新模型时先替换基线，再恢复选项加载。 */
    function reset(next?: M) {
        suspend();
        if (next) {
            original = snapshot(next);
        }
        model = snapshot(original);
        hooks.update?.(snapshot(model));
        resume();
    }
    /** 防止重复提交，校验通过后通知调用方并按需保存；成功时更新基线，取消后忽略迟到的结果。 */
    async function submit(action?: SubmitAction<M>) {
        if (attempt || hooks.disabled || hooks.readonly) {
            return;
        }
        const controller = (attempt = new AbortController());
        const { signal } = controller;
        summary = [];
        notify();
        try {
            const issues = await validate();
            if (signal.aborted) {
                return;
            }
            if (issues.length) {
                hooks.invalid?.(issues);
                return;
            }
            const data = payload();
            saving = true;
            notify();
            hooks.submit?.(data);
            if (!action || signal.aborted) {
                return;
            }
            const saved = await action(data, signal);
            if (signal.aborted) {
                return;
            }
            // 成功完成的请求不应再收到取消信号。
            attempt = undefined;
            reset(saved);
            hooks.success?.(saved);
        } catch (reason) {
            if (!signal.aborted) {
                hooks.failure?.(reason);
            }
        } finally {
            if (attempt === controller) {
                attempt = undefined;
                saving = false;
                notify();
            }
        }
    }
    return {
        /** 直接返回当前模型引用，修改字段应通过 change 触发联动和校验。 */
        get model() {
            return model;
        },
        /** 标记整轮提交是否进行中，包含保存前的异步校验阶段。 */
        get submitting() {
            return !!attempt;
        },
        /** 只返回未关联到字段的错误，获取完整列表请调用 errors()。 */
        get summary() {
            return summary;
        },
        register,
        configure,
        getState,
        change,
        replace,
        validate,
        submit,
        payload,
        retry,
        errors,
        clearErrors,
        setErrors,
        reset,
        /** 放弃当前编辑并恢复已有基线，不将未保存的值设为新基线。 */
        cancel: () => reset(),
        suspend,
        resume,
    };
}
