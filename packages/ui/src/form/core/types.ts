import type { Option } from '../../core/types';

export type FieldPath<M> = Extract<keyof M, string> | readonly [Extract<keyof M, string>, ...(string | number)[]];
export type FieldValue<M, P> = P extends keyof M
    ? M[P]
    : P extends readonly [infer K, ...infer Rest]
      ? K extends keyof M
          ? Rest extends []
              ? M[K]
              : FieldValue<NonNullable<M[K]>, Rest>
          : never
      : never;
export type Trigger = 'change' | 'blur' | 'submit';
export interface Rule<M, V> {
    trigger?: Trigger | readonly Trigger[];
    required?: boolean;
    message?: string;
    validate?(value: V, model: Readonly<M>, signal: AbortSignal): true | string | Promise<true | string>;
}
export type EditorSpec =
    | { kind: 'input' | 'textarea'; placeholder?: string; maxLength?: number }
    | { kind: 'number'; min?: number; max?: number; step?: number; precision?: number }
    | { kind: 'date'; min?: string; max?: string; range?: boolean }
    | { kind: 'checkbox' | 'switch' }
    | { kind: 'select' | 'treeSelect' | 'cascader'; options?: readonly Option[]; multiple?: boolean }
    | { kind: 'custom'; slot: string };

export interface FieldConfig<M, V = unknown> {
    path: FieldPath<M>;
    label: string;
    hint?: string;
    editor?: EditorSpec;
    rules?: readonly Rule<M, V>[];
    dependsOn?: readonly FieldPath<M>[];
    visible?: (model: Readonly<M>) => boolean;
    disabled?: boolean | ((model: Readonly<M>) => boolean);
    readonly?: boolean;
    loadOptions?: (model: Readonly<M>, signal: AbortSignal) => Promise<readonly Option[]>;
    span?: number;
}
export type FormField<M, P extends FieldPath<M> = FieldPath<M>> = FieldConfig<M, FieldValue<M, P>> & {
    path: P;
    editor: EditorSpec;
};
/** 用 `fieldFor<Model>()` 创建字段定义函数，按路径推断校验值类型并原样返回配置。 */
export function fieldFor<M>() {
    return <const P extends FieldPath<M>>(
        field: FormField<M, P> & ([FieldValue<M, P>] extends [never] ? never : unknown),
    ): FormField<M, P> => field;
}
export interface FieldIssue<M> {
    path?: FieldPath<M>;
    message: string;
    code?: string;
}
export interface SubmitPayload<M> {
    model: Readonly<M>;
    activePaths: readonly FieldPath<M>[];
    dirtyPaths: readonly FieldPath<M>[];
}
export type SubmitAction<M> = (payload: SubmitPayload<M>, signal: AbortSignal) => Promise<M>;
export interface FieldChange<M> {
    path: FieldPath<M>;
    value: unknown;
    previous: unknown;
}
export interface FormHandle<M> {
    validate(paths?: readonly FieldPath<M>[]): Promise<FieldIssue<M>[]>;
    validateField(path: FieldPath<M>): Promise<FieldIssue<M>[]>;
    clearErrors(paths?: readonly FieldPath<M>[]): void;
    setErrors(issues: readonly FieldIssue<M>[]): void;
    focus(path: FieldPath<M>): boolean;
    reset(next?: M): void;
    cancel(): void;
    submit(): Promise<void>;
}
