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
