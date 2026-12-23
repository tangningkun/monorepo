/** 连续输入停止后执行；页面停用时调用 cancel()。 */
export { default as debounce } from 'lodash-es/debounce.js';
/** 限制高频回调的执行频率；卸载前取消尾调用。 */
export { default as throttle } from 'lodash-es/throttle.js';
/** 对原始值去重并保留首次出现的顺序。 */
export { default as uniq } from 'lodash-es/uniq.js';
/** 按键去重，例如 uniqBy(rows, row => row.id)。 */
export { default as uniqBy } from 'lodash-es/uniqBy.js';
export { buildTree, flattenTree, groupBy, type TreeNode } from './collection';
export { createSearchMatcher, filterOptions, normalizeSearch, type SearchOption } from './search';
export { formatCurrency, formatNumber } from './number';
export { formatToDate, formatToDateTime, dateUtil } from './date';
export { warn, error } from './log';
export { localDay, isCalendarDay, moveDay, dateLimits, clampDay, monthWeeks, type CalendarLimits } from './calendar';
