import './style.scss';

export {
    installI18n,
    useI18n,
    useLocalizedTitle,
    languages,
    type Locale,
    type AppMessages,
    type LocaleBridge,
} from './i18n';
export { initTheme, theme, accents, changeTheme, toggleThemeMode, fontSize, fontSizes, changeFontSize } from './theme';
export { default as SysUiAppearance } from './sys-ui-appearance.vue';
export { default as SysUiLanguageMenu } from './sys-ui-language-menu.vue';
export { iconNames, isIconName, type IconName, type IconSize } from './icons';
export { default as SysUiModuleIcon } from './sys-ui-module-icon.vue';
export { default as SysUiPopover } from './sys-ui-popover.vue';
export { default as SysUiIcon } from './sys-ui-icon.vue';
export { default as SysUiBrandMark } from './sys-ui-brand-mark.vue';
export { default as SysUiThemeControls } from './sys-ui-theme-controls.vue';
export { default as SysUiStandaloneBar } from './sys-ui-standalone-bar.vue';
export { default as SysUiUserAvatar } from './sys-ui-user-avatar.vue';

export type {
    ControlSize,
    ControlProps,
    ControlEvents,
    Option,
    OptionKey,
    LoadChildren,
    DialogCloseReason,
} from './core/types';
export type { NumberConstraints } from './core/numbers';
export type { DateValue } from './core/calendar';
export type { TreeSelectValue, CascaderValue } from './core/hierarchy';
export { default as SysUiDatePicker } from './controls/sys-ui-date-picker.vue';
export { default as SysUiSelect } from './controls/sys-ui-select.vue';
export { default as SysUiTreeSelect } from './controls/sys-ui-tree-select.vue';
export { default as SysUiCascader } from './controls/sys-ui-cascader.vue';
export { default as SysUiDialog } from './controls/sys-ui-dialog.vue';
export { default as SysUiConfirmDialog } from './controls/sys-ui-confirm-dialog.vue';
export { default as SysUiButton } from './controls/sys-ui-button.vue';
export { default as SysUiInput } from './controls/sys-ui-input.vue';
export { default as SysUiNumberInput } from './controls/sys-ui-number-input.vue';
export { default as SysUiCheckbox } from './controls/sys-ui-checkbox.vue';
export { default as SysUiSwitch } from './controls/sys-ui-switch.vue';
export { default as SysUiTag } from './controls/sys-ui-tag.vue';
export { default as SysUiPagination } from './controls/sys-ui-pagination.vue';
export { default as SysUiEmpty } from './controls/sys-ui-empty.vue';
export { default as SysUiLoading } from './controls/sys-ui-loading.vue';
export { default as SysUiDrawer } from './controls/sys-ui-drawer.vue';
export { default as SysUiMessage } from './controls/sys-ui-message.vue';
export { default as SysUiRadioGroup } from './controls/sys-ui-radio-group.vue';
export { default as SysUiRadio } from './controls/sys-ui-radio.vue';
export { default as SysUiTextarea } from './controls/sys-ui-textarea.vue';
export { default as SysUiForm } from './form/view/sys-ui-form.vue';
export { default as SysUiFormItem } from './form/view/sys-ui-form-item.vue';
export { fieldFor } from './form/core/types';
export type * from './form/core/types';

export { default as SysUiDataGrid } from './grid/view/sys-ui-data-grid';
export { default as SysUiDataGridColumn } from './grid/view/sys-ui-data-grid-column.vue';
export { createQuery, runGridQuery, type GridGroup } from './grid/core/query';
export type * from './grid/core/types';
