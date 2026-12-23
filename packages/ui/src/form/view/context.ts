import type { InjectionKey, Ref } from 'vue';
import type { createForm } from '../core/form';

export type Values = Record<string, unknown>;
export const formContext: InjectionKey<{
    form: ReturnType<typeof createForm<Values>>;
    revision: Ref<number>;
    resetVersion: Ref<number>;
    targets: Map<string, () => boolean>;
    columns: () => number;
}> = Symbol('PrismForm');
