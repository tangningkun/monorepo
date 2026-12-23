import './styles/utilities.css';
import './styles/index.scss';

export { useAntConfig } from './theme/use-ant-config';

export {
    installI18n,
    useI18n,
    useLocalizedTitle,
    useOptionLabel,
    languages,
    type Locale,
    type AppMessages,
    type LocaleBridge,
} from './locales';
export { initTheme, theme, accents, changeTheme, toggleThemeMode, fontSize, fontSizes, changeFontSize } from './theme';
export { defineAsyncView } from './foundation/async-view';
export { useTextCopy, type TextCopyStatus } from './foundation/text-copy';
export { useDialogFocus, useOverlayOpen, useTooltipOpen } from './foundation/overlay';
export { usePagedQuery, type PageRequest, type PageResult, type PageLoader } from './foundation/paged-query';
export { useRemoteOptions, type RemoteOptions, type OptionQuery } from './foundation/remote-options';
export { default as PrismAppearance } from './theme/appearance';
export { default as PrismLanguageMenu } from './locales/prism-language-menu.vue';
export { iconNames, isIconName, type IconName, type IconSize } from './icons/registry';
export { default as PrismModuleIcon } from './icons/prism-module-icon.vue';
export { default as PrismIcon } from './icons/prism-icon.vue';
export { default as PrismBrandMark } from './components/prism-brand-mark.vue';
export { default as PrismThemeControls } from './theme/prism-theme-controls.vue';
export { default as PrismStandaloneBar } from './components/prism-standalone-bar.vue';
export { default as PrismUserAvatar } from './components/prism-user-avatar.vue';

export type { Option, OptionKey, LoadChildren } from './core/types';
export type { NumberConstraints } from './core/numbers';
export type { DateValue } from './core/calendar';
export type { TreeSelectValue, CascaderValue } from './core/hierarchy';
export { useTreeSearch, useTreeState, type TreeStateOptions, type TreeBranch } from './foundation/hierarchy';
export { default as PrismForm } from './form/view/prism-form.vue';
export { default as PrismFormItem } from './form/view/prism-form-item.vue';
export { fieldFor } from './form/core/types';
export { matchFieldPath } from './form/core/path';
export type * from './form/core/types';

export { default as PrismDataGrid } from './grid/view/prism-data-grid';
export { default as PrismDataGridColumn } from './grid/view/prism-data-grid-column.vue';
export { createQuery, applyGridFilters, runGridQuery, type GridGroup } from './grid/core/query';
export { localResult as localGridSaveResult } from './grid/core/changes';
export type * from './grid/core/types';
