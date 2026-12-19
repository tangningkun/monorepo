export type ControlSize = 'sm' | 'md' | 'lg';

export interface ControlProps<T> {
    modelValue?: T;
    defaultValue?: T;
    disabled?: boolean;
    readonly?: boolean;
    clearable?: boolean;
    size?: ControlSize;
}

export interface ControlEvents<T> {
    'update:modelValue': [value: T];
    change: [value: T];
    focus: [event: FocusEvent];
    blur: [event: FocusEvent];
}

export type DialogCloseReason = 'escape' | 'mask' | 'button' | 'external';
export type OptionKey = string | number;
export interface Option {
    value: OptionKey;
    label: string;
    labelEn?: string;
    disabled?: boolean;
    children?: readonly Option[];
    leaf?: boolean;
}
export type LoadChildren = (option: Option, signal: AbortSignal) => Promise<readonly Option[]>;
