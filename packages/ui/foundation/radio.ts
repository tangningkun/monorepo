import type { InjectionKey } from 'vue';
import type { OptionKey } from '../core/types';
export const radioContext: InjectionKey<{
    name: string;
    value: () => OptionKey | null;
    disabled: () => boolean;
    readonly: () => boolean;
    select: (value: OptionKey) => void;
}> = Symbol('SysUiRadioGroup');
