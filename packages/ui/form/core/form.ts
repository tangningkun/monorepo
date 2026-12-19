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
function empty(value: unknown) {
    return (
        value === null ||
        value === undefined ||
        (typeof value === 'string' && !value.trim()) ||
        (Array.isArray(value) && !value.length)
    );
}
function hasOption(options: readonly Option[], value: unknown): boolean {
    return options.some((item) => item.value === value || (!!item.children && hasOption(item.children, value)));
}

export function createForm<M extends object>(initial: M, hooks: Hooks<M> = {}, baseline = initial) {
    type Path = FieldPath<M>;
    type Issue = FieldIssue<M>;
    const entries = new Map<string, Entry<M>>();
    let model = snapshot(initial);
    let original = snapshot(baseline);
    let summary: Issue[] = [];
    let attempt: AbortController | undefined;
    let saving = false;
    const notify = () => hooks.notify?.();
    const message = (code: Parameters<NonNullable<Hooks<M>['message']>>[0]) => hooks.message?.(code) ?? code;
    const visible = (field: FieldConfig<M>, values = model) => field.visible?.(values) ?? true;
    const disabled = (field: FieldConfig<M>, values = model) =>
        !!(hooks.disabled || (typeof field.disabled === 'function' ? field.disabled(values) : field.disabled));
    const active = (field: FieldConfig<M>, values = model) =>
        visible(field, values) && !disabled(field, values) && !field.readonly && !hooks.readonly;
    const errors = () => [...summary, ...Array.from(entries.values()).flatMap((e) => e.issues)];
    function abortAttempt() {
        attempt?.abort();
        attempt = undefined;
        saving = false;
    }
    function invalidateValidation() {
        abortAttempt();
        entries.forEach((entry) => entry.validation?.abort());
    }
    function stop(entry: Entry<M>) {
        entry.validation?.abort();
        entry.loading?.abort();
        entry.loading = undefined;
        entry.failed = false;
        entry.issues = [];
    }
    function suspend() {
        abortAttempt();
        entries.forEach(stop);
        summary = [];
        notify();
    }
    function checkDependencies(field: FieldConfig<M>) {
        const seen = new Set<string>();
        const root = fieldKey(field.path);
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
    async function retry(path: Path) {
        const entry = entries.get(fieldKey(path));
        if (entry) {
            await load(entry);
        }
    }
    function error(entry: Entry<M>, text: string, code?: string) {
        entry.issues = [{ path: entry.field.path, message: text, code }];
        notify();
        return entry.issues;
    }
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
    async function validate(paths?: readonly Path[], trigger: Trigger = 'submit') {
        const keys = paths?.map(fieldKey);
        const selected = Array.from(entries.values()).filter((e) => !keys || keys.includes(fieldKey(e.field.path)));
        const values = snapshot(model);
        return (await Promise.all(selected.map((e) => check(e, trigger, values)))).flat();
    }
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
    function payload(): SubmitPayload<M> {
        const fields = Array.from(entries.values()).map((e) => e.field);
        return {
            model: snapshot(model),
            activePaths: fields.filter((f) => active(f)).map((f) => f.path),
            dirtyPaths: fields.map((f) => f.path).filter((path) => !same(read(original, path), read(model, path))),
        };
    }
    function resume() {
        for (const entry of entries.values()) {
            if (entry.field.loadOptions && active(entry.field)) {
                void load(entry);
            }
        }
        notify();
    }
    function reset(next?: M) {
        suspend();
        if (next) {
            original = snapshot(next);
        }
        model = snapshot(original);
        hooks.update?.(snapshot(model));
        resume();
    }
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
        get model() {
            return model;
        },
        get submitting() {
            return !!attempt;
        },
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
        cancel: () => reset(),
        suspend,
        resume,
    };
}
