import type { examples } from '../catalog';
import { entry, text, type Example } from './api-helpers';
import { feedbackApi } from './feedback-api';
import { navigationApi } from './navigation-api';
import { processApi } from './process-api';
import { queryApi } from './query-api';
import { treeApi } from './tree-api';

export type { Example } from './api-helpers';

const REQUIRED = text('必填', 'Required');
const DISABLED = entry('disabled', 'boolean', '禁用控件。', 'Disable interaction.', 'false');
const SIZE = entry('size', "'small' | 'middle' | 'large'", '控件尺寸。', 'Control size.');
const CLEAR = entry('allowClear', 'boolean', '显示清空按钮。', 'Show a clear button.', 'false');
const PLACEHOLDER = entry('placeholder', 'string', '空值提示。', 'Hint when empty.');
const READONLY = entry('readonly', 'boolean', '只读，仍可复制。', 'Allow copying but not editing.', 'false');
const LIMIT = entry('maxlength', 'number', '最大字符数。', 'Maximum character count.');
const COUNT = entry('showCount', 'boolean | object', '显示字数。', 'Show a character count.', 'false');
const OPEN = entry('open', 'boolean', '用 v-model:open 控制显示。', 'Bind visibility with v-model:open.', 'false');
const TITLE = entry('title', 'string | VNode', '标题。', 'Title.');
const BODY = entry('default', '—', '正文。', 'Body content.');
const FOOTER = entry('footer', '—', '自定义底部操作。', 'Customize footer actions.');
const MASK = entry('maskClosable', 'boolean', '点击遮罩关闭。', 'Close on a mask click.', 'true');
const LOADING = entry('loading', 'boolean', '显示加载状态。', 'Show a loading indicator.', 'false');
const CHECKED = entry(
    'checked',
    'boolean',
    '用 v-model:checked 绑定选中状态。',
    'Bind selection with v-model:checked.',
    'false',
);
const PRESS_ENTER = entry('pressEnter', 'event: KeyboardEvent', '按下回车。', 'Enter was pressed.');
const TEXT_EVENTS = [
    entry('change', 'event: Event', '从事件目标读取文本。', 'Read text from the event target.'),
    PRESS_ENTER,
    entry('blur', 'event: FocusEvent', '失去焦点。', 'Focus left the field.'),
];
const FOCUS = [entry('focus / blur', '() => void', '聚焦或移出焦点。', 'Focus or blur the field.')];
const SEARCH = entry('showSearch', 'boolean', '允许搜索选项。', 'Enable option search.');
const NO_MATCH = entry('notFoundContent', '—', '无匹配项时显示。', 'Content when no options match.');
const OPTIONS = entry('options', 'Option[]', '用 label 和 value 定义选项。', 'Define choices with label and value.');
const SEARCH_EVENT = entry('search', 'value: string', '搜索词变化。', 'Search text changed.');
const DROPDOWN = entry('dropdownVisibleChange', 'open: boolean', '下拉面板显隐变化。', 'Dropdown visibility changed.');
const MODAL = {
    component: 'Modal',
    props: [
        OPEN,
        TITLE,
        MASK,
        entry('keyboard', 'boolean', '允许按 Esc 关闭。', 'Allow Escape to close.', 'true'),
        entry('confirmLoading', 'boolean', '确定按钮显示加载状态。', 'Show a spinner on OK.', 'false'),
        entry('okText / cancelText', 'string | VNode', '确定与取消按钮文字。', 'Labels for OK and Cancel.'),
        entry('okButtonProps / cancelButtonProps', 'ButtonProps', '配置底部按钮。', 'Configure the footer buttons.'),
        entry('footer', 'VNode | null', '传 null 隐藏默认按钮。', 'Pass null to hide the default buttons.'),
    ],
    events: [
        entry('ok', 'event: MouseEvent', '点击确定。', 'OK was clicked.'),
        entry('cancel', 'event: Event', '点击取消、关闭按钮、遮罩或按 Esc。', 'Cancel, close, mask click or Escape.'),
    ],
    slots: [BODY, entry('title', '—', '自定义标题。', 'Customize the title.'), FOOTER],
};

/** 给使用 v-model:value 的控件生成双语属性说明，类型由具体示例指定。 */
function value(type: string) {
    return entry('value', type, '用 v-model:value 绑定当前值。', 'Bind the current value with v-model:value.');
}

export const exampleApi: Readonly<Record<string, Example>> = {
    ...feedbackApi,
    ...navigationApi,
    ...processApi,
    ...queryApi,
    ...treeApi,
    form: {
        component: 'PrismForm · PrismFormItem',
        usage: text(
            '传入完整初值或绑定 v-model。可以配置 fields，也可以在表单项插槽中绑定 control。',
            'Provide initial values or v-model. Configure fields or bind control inside a form item.',
        ),
        props: [
            entry(
                'modelValue / initialValues',
                'M',
                '当前模型与独立的重置基线，至少提供一个。',
                'Current model and reset baseline. Provide at least one.',
            ),
            entry(
                'fields',
                'FormField<M>[]',
                '用 fieldFor<M>() 定义路径、编辑器、规则及依赖。',
                'Define paths, editors, rules and dependencies with fieldFor<M>().',
                '[]',
            ),
            entry('columns', 'number', '窄屏自动使用单列。', 'Narrow forms use one column.', '1'),
            entry('labelPosition', "'top' | 'left'", '标签位置。', 'Label position.', "'top'"),
            DISABLED,
            entry('readonly', 'boolean', '只读时不提交。', 'Read-only forms cannot submit.', 'false'),
            entry(
                'validateOn',
                'Trigger[]',
                '未单独指定触发方式的规则使用此配置。提交始终检查全部活动规则。',
                'Default rule triggers. Submitting checks all active rules.',
                "['blur','submit']",
            ),
            entry(
                'submitAction',
                '(payload, signal) => Promise<M>',
                '返回新基线。未提供时只触发 submit。',
                'Return the new baseline. Omit to emit submit only.',
            ),
            entry(
                'FormItem · path / label',
                'FieldPath<M> / string',
                '字段路径和标签。',
                'Field path and label.',
                REQUIRED,
            ),
            entry(
                'FormItem · rules / dependsOn',
                'Rule[] / FieldPath<M>[]',
                '校验规则和依赖字段。',
                'Validation rules and dependent paths.',
            ),
            entry('FormItem · hint / span', 'string / number', '辅助说明和跨列数。', 'Hint and column span.'),
            entry(
                'FormItem · visible / disabled / readonly',
                'predicate / boolean | predicate / boolean',
                '根据模型调整可见性和编辑权限。',
                'Control visibility and editability from the model.',
            ),
            entry(
                'FormItem · loadOptions',
                '(model, signal) => Promise<Option[]>',
                '依赖变化时重新加载选项；待确认期间只回显旧值，不允许选择。',
                'Reload choices when dependencies change. Previous values are visible but cannot be changed until verified.',
            ),
        ],
        events: [
            entry(
                'update:modelValue',
                'model: M',
                '用户修改、重置或保存回填。',
                'User input, reset or normalized save result.',
            ),
            entry('field-change', '{ path, value, previous }', '单个字段变化。', 'A field changed.'),
            entry('invalid', 'FieldIssue[]', '提交校验未通过。', 'Submit validation failed.'),
            entry(
                'submit',
                'SubmitPayload<M>',
                '校验通过。使用 submitAction 时只作通知。',
                'Validation passed. With submitAction this is a notification only.',
            ),
            entry('success / submit-error', 'M / unknown', '保存成功或失败。', 'Save succeeded or failed.'),
            entry('reset / cancel', 'M / —', '恢复基线或取消操作。', 'Reset or cancel.'),
        ],
        slots: [
            entry('default', '—', '在配置字段之后添加表单项。', 'Add items after configured fields.'),
            entry('actions', '{ submitting, submit, reset, cancel }', '表单操作区。', 'Form actions.'),
            entry(
                'FormItem · default / custom',
                '{ control, checkedControl, model, errors }',
                '普通控件用 v-bind="control" 绑定 value，Switch 和 Checkbox 用 v-bind="checkedControl" 绑定 checked。',
                'Use v-bind="control" for value or v-bind="checkedControl" for checked on Switch and Checkbox.',
            ),
        ],
        methods: [
            entry(
                'validate / validateField',
                '(paths? / path) => Promise<FieldIssue[]>',
                '校验全部或指定字段。',
                'Check all or specific fields.',
            ),
            entry('setErrors / clearErrors', '(issues) / (paths?)', '映射保存错误或清除提示。', 'Set or clear errors.'),
            entry(
                'focus',
                '(path) => boolean',
                '定位字段，返回是否成功聚焦。',
                'Focus a field and report whether focus moved.',
            ),
            entry('reset', '(next?: M) => void', '恢复或替换基线。', 'Restore or replace the baseline.'),
            entry(
                'submit / cancel',
                '() => Promise<void> / () => void',
                '提交或取消并恢复草稿。',
                'Submit or cancel and restore the baseline.',
            ),
        ],
        types: [
            entry(
                'FieldPath<M>',
                'string | readonly (string | number)[]',
                '字符串按完整键处理，数组表示嵌套路径。',
                'A literal key or a nested path.',
            ),
            entry(
                'FieldIssue<M>',
                '{ path?, code?, message }',
                '未知路径显示在摘要。',
                'Unmapped errors appear in the summary.',
            ),
            entry(
                'SubmitPayload<M>',
                '{ model, activePaths, dirtyPaths }',
                '完整快照、可提交路径及相对基线的变更路径。',
                'Snapshot, editable paths and changes since reset.',
            ),
        ],
    },
    drawer: {
        component: 'Drawer',
        usage: text(
            '用 v-model:open 控制抽屉。需要确认关闭时改用 :open 和 @close。',
            'Bind v-model:open, or use :open and @close to guard dismissal.',
        ),
        props: [
            OPEN,
            TITLE,
            MASK,
            entry('placement', "'top' | 'right' | 'bottom' | 'left'", '滑出方向。', 'Drawer placement.', "'right'"),
            entry('width', 'number | string', '左右抽屉的宽度。', 'Width for left and right drawers.'),
        ],
        events: [
            entry('close', 'event: Event', '请求关闭抽屉。', 'Dismissal was requested.'),
            entry('afterOpenChange', 'open: boolean', '开关动画结束。', 'The transition finished.'),
        ],
        slots: [BODY, FOOTER, entry('extra', '—', '标题旁的操作。', 'Actions beside the title.')],
    },
    message: {
        component: 'Alert · message',
        usage: text(
            '用 Alert 显示行内反馈。调用 message.success({ content, key }) 显示短暂提示，相同 key 会更新已有提示。',
            'Use Alert for inline feedback. Call message.success({ content, key }) for a toast and reuse the key to update it.',
        ),
        props: [
            entry('message', 'string | VNode', '提示文字。', 'Alert text.'),
            entry('description', 'string | VNode', '详细说明。', 'Additional details.'),
            entry('type', "'success' | 'info' | 'warning' | 'error'", '提示类型。', 'Alert type.', "'info'"),
            entry('showIcon', 'boolean', '显示类型图标。', 'Show the status icon.', 'false'),
            entry('closable', 'boolean', '显示关闭按钮。', 'Show the close button.', 'false'),
        ],
        events: [entry('close', 'event: MouseEvent', '点击关闭按钮。', 'The close button was clicked.')],
        slots: [entry('message / description', '—', '自定义提示或详情。', 'Customize the alert or its details.')],
    },
    'radio-group': {
        component: 'RadioGroup',
        usage: text(
            '通过 options 或 Radio 子组件提供互斥选项。',
            'Supply mutually exclusive choices via options or Radio children.',
        ),
        props: [value('string | number | boolean'), OPTIONS, DISABLED, SIZE],
        events: [
            entry(
                'change',
                'event: RadioChangeEvent',
                '从 event.target.value 读取选项值。',
                'Read the choice from event.target.value.',
            ),
        ],
        slots: [entry('default', '—', '放置 Radio 或 RadioButton。', 'Add Radio or RadioButton children.')],
    },
    textarea: {
        component: 'Textarea',
        usage: text(
            '用 v-model:value 编辑多行文本，按需配置行数或自动高度。',
            'Bind multiline text with v-model:value and set rows or autoSize.',
        ),
        props: [
            value('string'),
            PLACEHOLDER,
            DISABLED,
            READONLY,
            CLEAR,
            LIMIT,
            COUNT,
            entry('rows', 'number', '可见行数。', 'Visible rows.'),
            entry(
                'autoSize',
                'boolean | { minRows?, maxRows? }',
                '随内容调整高度。',
                'Resize to fit content.',
                'false',
            ),
        ],
        events: TEXT_EVENTS,
        slots: [],
        methods: FOCUS,
    },
    button: {
        component: 'Button',
        usage: text(
            'type 控制外观，html-type 指定原生表单行为。',
            'Use type for appearance and html-type for native form behavior.',
        ),
        props: [
            entry(
                'type',
                "'primary' | 'default' | 'dashed' | 'link' | 'text'",
                '按钮样式。',
                'Button style.',
                "'default'",
            ),
            entry('htmlType', "'button' | 'submit' | 'reset'", '原生按钮类型。', 'Native button type.', "'button'"),
            SIZE,
            DISABLED,
            entry(
                'loading',
                'boolean | { delay: number }',
                '加载时阻止重复点击。',
                'Prevent repeated clicks while loading.',
                'false',
            ),
            entry('danger', 'boolean', '标记危险操作。', 'Highlight a destructive action.', 'false'),
        ],
        events: [entry('click', 'event: MouseEvent', '点击按钮。', 'Button clicked.')],
        slots: [entry('default / icon', '—', '按钮内容和图标。', 'Button label and icon.')],
    },
    'copy-text': {
        component: 'useTextCopy',
        usage: text(
            '在 setup 中调用 useTextCopy()，从用户点击事件调用 copy。用 status 显示结果，待复制的内容变化时调用 reset()。',
            'Call useTextCopy() in setup and invoke copy from a user action. Show feedback with status and call reset() when the text changes.',
        ),
        props: [
            entry(
                'source',
                'string | (() => Promise<string>)',
                'copy 的第一个参数。可传入文本，或在点击时异步读取文本。',
                'First argument to copy. Pass text or a function that loads it on demand.',
                REQUIRED,
            ),
            entry(
                'onManual',
                '(text: string) => void',
                'copy 的可选回调。剪贴板写入失败时接收原文，方便展示或选中。',
                'Optional callback to copy. If the clipboard write fails, display or select the supplied text.',
            ),
        ],
        events: [],
        slots: [],
        methods: [
            entry(
                'copy',
                '(source, onManual?) => Promise<void>',
                '每次调用清除上次提示。仅最新操作更新状态，成功提示保留两秒。',
                'Clear previous feedback. Only the latest operation updates status. Success lasts two seconds.',
            ),
            entry(
                'reset',
                '() => void',
                '恢复空闲并忽略旧结果，无法撤回已发起的剪贴板写入。页面停用或卸载时自动执行。',
                'Return to idle and ignore previous results. Writes already in progress cannot be undone. Runs on deactivation or unmount.',
            ),
        ],
        types: [
            entry(
                'status',
                'Readonly<Ref<TextCopyStatus>>',
                '当前复制状态。每次调用 useTextCopy() 都会创建一份独立状态。',
                'Current copy status. Each call to useTextCopy() creates an independent state.',
            ),
            entry(
                'TextCopyStatus',
                "'idle' | 'pending' | 'copied' | 'manual' | 'failed'",
                '空闲、处理中、已复制、需手动复制或取值失败。取值失败时不会写入剪贴板。',
                'Idle, working, copied, manual copy required or source unavailable. A failed lookup skips the clipboard write.',
            ),
        ],
    },
    input: {
        component: 'Input',
        usage: text(
            '用 v-model:value 同步文本。监听 @press-enter 提交搜索时，先排除输入法选词事件（isComposing）。',
            'Bind text with v-model:value. Ignore IME composition (isComposing) before submitting a search in @press-enter.',
        ),
        props: [
            value('string'),
            PLACEHOLDER,
            SIZE,
            DISABLED,
            READONLY,
            CLEAR,
            LIMIT,
            COUNT,
            entry('type', 'string', '原生输入类型。', 'Native input type.', "'text'"),
            entry('status', "'error' | 'warning'", '校验状态。', 'Validation status.'),
        ],
        events: TEXT_EVENTS,
        slots: [entry('prefix / suffix', '—', '输入框前后缀。', 'Input prefix and suffix.')],
        methods: FOCUS,
    },
    'number-input': {
        component: 'InputNumber',
        usage: text(
            '用 min、max 限定范围，step 控制每次增减的数值。',
            'Set bounds with min and max and adjust increments with step.',
        ),
        props: [
            value('number | string | null'),
            SIZE,
            DISABLED,
            READONLY,
            entry('min / max', 'number', '最小值和最大值。', 'Lower and upper bounds.'),
            entry('step', 'number | string', '增减步长。', 'Step size.', '1'),
            entry('precision', 'number', '小数位数。', 'Decimal places.'),
            entry('stringMode', 'boolean', '以字符串返回高精度数值。', 'Return precise values as strings.', 'false'),
        ],
        events: [
            entry(
                'change',
                'value: number | string | null',
                '数值变化，清空时为 null。',
                'Value changed; null when cleared.',
            ),
            PRESS_ENTER,
        ],
        slots: [entry('prefix', '—', '输入前缀。', 'Input prefix.')],
        methods: FOCUS,
    },
    select: {
        component: 'Select',
        usage: text(
            '用 options 填充列表。按标签搜索时设置 option-filter-prop="label"。切换来源时清空旧选项，在 notFoundContent 插槽中根据 loading 区分查询中和无匹配。',
            'Supply options and set option-filter-prop="label" to search by label. Clear stale options when the source changes. Use loading in the notFoundContent slot to distinguish a pending query from no matches.',
        ),
        props: [
            value('string | number | (string | number)[]'),
            OPTIONS,
            SEARCH,
            CLEAR,
            DISABLED,
            LOADING,
            PLACEHOLDER,
            entry('mode', "'multiple' | 'tags'", '多选或自由输入标签。', 'Select multiple options or enter tags.'),
            entry('optionFilterProp', 'string', '搜索匹配的选项字段。', 'Option field used for filtering.', "'value'"),
        ],
        events: [
            entry('change', 'value, option', '选中值与对应选项。', 'Selected values and options.'),
            SEARCH_EVENT,
            entry(
                'inputKeyDown',
                'event: KeyboardEvent',
                '输入法组词时阻止按键冒泡，避免误选或关闭下拉。',
                'Stop key events from bubbling during IME composition to avoid selecting or closing the list.',
            ),
            DROPDOWN,
        ],
        slots: [entry('option', 'option', '自定义选项内容。', 'Render an option.'), NO_MATCH],
        methods: FOCUS,
    },
    'date-picker': {
        component: 'DatePicker · RangePicker',
        usage: text(
            '单日用 DatePicker，区间用 RangePicker。默认绑定 Dayjs，指定 value-format 可绑定字符串。',
            'Use DatePicker for a date or RangePicker for a range. Set value-format to bind strings instead of Dayjs values.',
        ),
        props: [
            value('Dayjs | string | [Dayjs, Dayjs] | [string, string] | null'),
            DISABLED,
            SIZE,
            entry('allowClear', 'boolean', '允许清空日期。', 'Allow clearing dates.', 'true'),
            entry('format', 'string | string[] | Function', '输入与显示格式。', 'Input and display format.'),
            entry('valueFormat', 'string', '绑定值格式。', 'Bound value format.'),
            entry('disabledDate', '(date: Dayjs) => boolean', '返回 true 禁用该日。', 'Return true to disable a date.'),
        ],
        events: [
            entry('change', 'date, dateString', '日期或区间变化。', 'Date or range changed.'),
            entry('openChange', 'open: boolean', '日历显隐变化。', 'Calendar visibility changed.'),
        ],
        slots: [
            entry('dateRender', '{ current, today }', '自定义日期单元格。', 'Render a date cell.'),
            entry('renderExtraFooter', '—', '日历底部内容。', 'Extra calendar footer.'),
        ],
    },
    'tree-select': {
        component: 'TreeSelect',
        usage: text(
            '传入 tree-data，用 tree-checkable 开启勾选。父子独立时，值包含标签。',
            'Provide tree-data and enable tree-checkable. Independent checking returns labeled values.',
        ),
        props: [
            value('string | number | (string | number)[] | LabeledValue[]'),
            DISABLED,
            CLEAR,
            SEARCH,
            entry(
                'treeData',
                'TreeNode[]',
                '节点包含 title、value 和可选 children。',
                'Nodes have title, value and optional children.',
            ),
            entry('treeCheckable', 'boolean', '显示复选框。', 'Show checkboxes.', 'false'),
            entry(
                'treeCheckStrictly',
                'boolean',
                '父子独立，启用 labelInValue。',
                'Check independently and enable labelInValue.',
                'false',
            ),
            entry('loadData', '(node) => Promise<void>', '异步加载子节点。', 'Load children asynchronously.'),
        ],
        events: [
            entry('change', 'value, label, extra', '选择变化。', 'Selection changed.'),
            entry('treeExpand', 'expandedKeys', '展开的节点键。', 'Expanded node keys.'),
            DROPDOWN,
        ],
        slots: [entry('title', 'node', '自定义节点标题。', 'Render a node title.'), NO_MATCH],
    },
    cascader: {
        component: 'Cascader',
        usage: text(
            '用嵌套 options 定义层级。单选绑定完整路径，多选绑定路径数组。',
            'Nest options to define levels. Bind one path or an array of paths in multiple mode.',
        ),
        props: [
            value('(string | number)[] | (string | number)[][]'),
            OPTIONS,
            DISABLED,
            entry('multiple', 'boolean', '允许多选。', 'Allow multiple paths.', 'false'),
            entry('changeOnSelect', 'boolean', '选择中间层也更新值。', 'Update on intermediate selections.', 'false'),
            entry('loadData', '(selectedOptions) => void', '展开时加载子选项。', 'Load child options on expansion.'),
        ],
        events: [
            entry('change', 'value, selectedOptions', '返回路径与选项。', 'Return paths and selected options.'),
            DROPDOWN,
        ],
        slots: [
            entry(
                'displayRender',
                '{ labels, selectedOptions }',
                '自定义单选路径文本。',
                'Render the single selected path.',
            ),
            NO_MATCH,
        ],
    },
    checkbox: {
        component: 'Checkbox',
        usage: text(
            '用 v-model:checked 绑定布尔值。全选框的半选状态由已选数量计算。',
            'Bind a boolean with v-model:checked. Derive the mixed state from the selection count.',
        ),
        props: [CHECKED, DISABLED, entry('indeterminate', 'boolean', '显示半选状态。', 'Show a mixed state.', 'false')],
        events: [
            entry(
                'change',
                'event: CheckboxChangeEvent',
                '从 event.target.checked 读取状态。',
                'Read event.target.checked.',
            ),
        ],
        slots: [entry('default', '—', '复选框标签。', 'Checkbox label.')],
    },
    switch: {
        component: 'Switch',
        usage: text(
            '用 v-model:checked 即时切换。需要先保存时，用 :checked 和 @change 手动更新。',
            'Bind v-model:checked for immediate changes, or use :checked and @change to save before updating.',
        ),
        props: [
            entry('checked', 'boolean | string | number', '当前开关值。', 'Current switch value.', 'false'),
            entry(
                'checkedValue / unCheckedValue',
                'boolean | string | number',
                '开启和关闭对应的值。',
                'Values for on and off.',
                'true / false',
            ),
            DISABLED,
            LOADING,
            entry('size', "'default' | 'small'", '开关尺寸。', 'Switch size.', "'default'"),
        ],
        events: [entry('change', 'checked, event', '切换后的值及原始事件。', 'New value and original event.')],
        slots: [
            entry('checkedChildren / unCheckedChildren', '—', '开启和关闭时的内容。', 'Content for on and off states.'),
        ],
    },
    tag: {
        component: 'Tag',
        usage: text(
            '用 color 区分状态。关闭标签时同步移除列表中的对应项。',
            'Use color for status and remove the corresponding list item on close.',
        ),
        props: [
            entry('color', 'string', '预设色或自定义颜色。', 'Preset or custom color.'),
            entry('closable', 'boolean', '显示关闭按钮。', 'Show the close button.', 'false'),
        ],
        events: [
            entry(
                'close',
                'event: MouseEvent',
                '调用 preventDefault() 阻止关闭。',
                'Call preventDefault() to keep the tag open.',
            ),
        ],
        slots: [entry('default / icon', '—', '标签文字和图标。', 'Tag content and icon.')],
    },
    dialog: {
        ...MODAL,
        usage: text(
            '用 v-model:open 控制 Modal。需要拦截取消操作时用 :open 和 @cancel。',
            'Bind Modal with v-model:open or use :open and @cancel to guard dismissal.',
        ),
    },
    'confirm-dialog': {
        ...MODAL,
        usage: text(
            '用 Modal 的 @ok 处理确认，提交期间设置 confirm-loading，成功后再关闭。',
            'Handle confirmation with Modal’s @ok. Set confirm-loading while saving and close only on success.',
        ),
    },
    pagination: {
        component: 'Pagination',
        usage: text(
            '用 v-model:current 和 v-model:pageSize 分别绑定页码与每页条数。',
            'Bind the page and page size with v-model:current and v-model:pageSize.',
        ),
        props: [
            entry('current', 'number', '当前页，从 1 开始。', 'Current page, starting at one.'),
            entry('pageSize', 'number', '每页条数。', 'Items per page.'),
            entry('total', 'number', '记录总数。', 'Total items.', '0'),
            entry('showSizeChanger', 'boolean', '显示每页条数选择器。', 'Show the page size selector.'),
            entry('pageSizeOptions', 'string[]', '可选的每页条数。', 'Available page sizes.'),
            DISABLED,
        ],
        events: [
            entry('change', 'page, pageSize', '页码或每页条数变化。', 'Page or page size changed.'),
            entry('showSizeChange', 'current, size', '每页条数变化。', 'Page size changed.'),
        ],
        slots: [entry('itemRender', '{ page, type, originalElement }', '自定义分页项。', 'Render a pagination item.')],
    },
    empty: {
        component: 'Empty',
        usage: text(
            '用 description 说明空状态，在默认插槽中提供下一步操作。',
            'Explain the empty state with description and offer actions in the default slot.',
        ),
        props: [
            entry('description', 'string | VNode', '空状态说明。', 'Empty state description.'),
            entry('image', 'string | VNode', '图片地址或自定义图形。', 'Image URL or custom graphic.'),
        ],
        events: [],
        slots: [
            entry('default', '—', '底部操作。', 'Footer actions.'),
            entry('image / description', '—', '自定义图片和说明。', 'Customize the image and description.'),
        ],
    },
    loading: {
        component: 'Spin',
        usage: text(
            '用 Spin 包裹加载区域，绑定 spinning。用 delay 避免短请求闪烁。',
            'Wrap content in Spin and bind spinning. Use delay to avoid flicker on short requests.',
        ),
        props: [
            entry('spinning', 'boolean', '显示加载指示器。', 'Show the spinner.', 'true'),
            entry('delay', 'number', '延迟显示的毫秒数。', 'Display delay in milliseconds.'),
            entry('tip', 'string', '加载提示。', 'Loading text.'),
            entry('size', "'small' | 'default' | 'large'", '指示器大小。', 'Spinner size.', "'default'"),
        ],
        events: [],
        slots: [
            entry('default', '—', '加载区域内容。', 'Content being loaded.'),
            entry('indicator', '—', '自定义加载图标。', 'Custom spinner icon.'),
        ],
    },
    'data-grid': {
        component: 'PrismDataGrid',
        usage: text(
            '用 row-key 标识每条记录，传入本地 rows 或远程 load。列可用 columns 数组或 PrismDataGridColumn 声明。按住 Shift 点击表头可追加排序；按需启用选择、分组、编辑、虚拟滚动与导出。',
            'Identify each row with row-key and supply either rows or load. Define columns with an array or PrismDataGridColumn children. Shift-click headers to add sort keys. Opt into selection, groups, editing, virtual scrolling and CSV export.',
        ),
        props: [
            entry(
                'rowKey',
                'RowIdentity<T>',
                '唯一、稳定的字符串或数字键字段，或取键函数。',
                'Stable, unique string or numeric key field, or a key getter.',
                REQUIRED,
            ),
            entry(
                'rows',
                'readonly T[]',
                '本地全集，与 load 二选一。编辑时用 v-model:rows 接收新数组。',
                'Local data, exclusive with load. Bind v-model:rows to receive edits.',
            ),
            entry(
                'load',
                'GridLoad<T>',
                '远程分页读取；返回本页、匹配总数和全集汇总。',
                'Load a remote page, total and filtered summaries.',
            ),
            entry(
                'columns',
                'GridColumn<T>[]',
                '列配置。使用声明式列时请省略。',
                'Column definitions. Omit when using child columns.',
            ),
            entry(
                'query',
                'GridQuery',
                '受控查询，使用 v-model:query 接收更新。',
                'Controlled query. Bind with v-model:query.',
            ),
            entry(
                'defaultQuery',
                'Partial<GridQuery>',
                '非受控查询初始值，页码从 1 起。',
                'Initial uncontrolled query. Pages start at one.',
                'createQuery()',
            ),
            entry(
                'paging',
                'boolean',
                '是否分页。远程模式必须开启。',
                'Enable paging. Required for remote data.',
                'true',
            ),
            entry(
                'pageSizes',
                'number[]',
                '可选页容量；空数组隐藏容量选择器。',
                'Available page sizes. An empty array hides the selector.',
                '[10, 20, 50, 100]',
            ),
            entry(
                'summaries',
                'SummarySpec[]',
                '本页、过滤全集或完整分组的汇总。',
                'Aggregate a page, filtered data or full groups.',
                '[]',
            ),
            entry(
                'selection',
                "'none' | 'single' | 'multiple'",
                '表头全选仅影响本页可选行。',
                'Select all affects eligible rows on this page only.',
                "'none'",
            ),
            entry(
                'selectedKeys',
                'RowKey[]',
                '跨页保留的选择键。搜索或过滤变化时请求清空。',
                'Keep selection across pages. Search and filter changes request a reset.',
                '[]',
            ),
            entry(
                'isRowSelectable',
                '(row: T) => boolean',
                '返回 false 禁止选择该行。',
                'Return false to prevent row selection.',
            ),
            entry('expandedKeys', 'RowKey[]', '控制 detail 插槽的展开行。', 'Expanded rows for the detail slot.', '[]'),
            entry('columnChooser', 'boolean', '显示列设置入口。', 'Show column settings.', 'true'),
            entry(
                'columnState',
                'GridColumnState[]',
                '按列 ID 恢复顺序、可见性、宽度及固定位置。',
                'Restore order, visibility, widths and pins by column ID.',
            ),
            entry(
                'groupable',
                'boolean',
                '显示本地分组选择器；多级分组用 query.groupBy。',
                'Show the local grouping selector. Use query.groupBy for nested groups.',
                'false',
            ),
            entry(
                'editing',
                'GridEditing<T>',
                '选择模式并独立授权新增、修改和删除。',
                'Choose an edit mode and enable insert, update or delete separately.',
            ),
            entry(
                'save',
                'GridSave<T>',
                '一次提交变更集，远程编辑必填。失败保留草稿。',
                'Commit a change set. Required for remote editing. Failures keep drafts.',
            ),
            entry(
                'virtual',
                'GridVirtual',
                '定高行虚拟渲染。与分组、详情或编辑组合时改为分页。',
                'Window fixed-height rows. Groups, details or editing switch to paging.',
            ),
            entry(
                'allowExport',
                'boolean',
                '按当前可见列导出 CSV；不请求未加载的远程记录。',
                'Export visible columns to CSV. Never fetches missing remote rows.',
                'false',
            ),
        ],
        events: [
            entry(
                'update:query',
                'GridQuery',
                '搜索、过滤、排序、分组或分页改变。',
                'Search, filters, ordering, grouping or paging changed.',
            ),
            entry('update:rows', 'T[]', '本地编辑保存成功。', 'Local changes committed.'),
            entry('update:selectedKeys', 'RowKey[]', '选择键发生变化。', 'Selected keys changed.'),
            entry('update:expandedKeys', 'RowKey[]', '展开键发生变化。', 'Expanded keys changed.'),
            entry(
                'update:columnState',
                'GridColumnState[]',
                '列设置或宽度已提交。',
                'Column layout or resize committed.',
            ),
            entry('row-click', '{ row, key }', '点击行的非交互区域。', 'A non-interactive part of a row was clicked.'),
            entry(
                'selection-change',
                '{ keys, added, removed }',
                '当前选择与本次增减的键。',
                'Current selection and its key delta.',
            ),
            entry('load-start', 'GridRequest', '开始读取远程页。', 'A remote request started.'),
            entry(
                'loaded',
                'GridResult<T>',
                '最新远程响应已通过校验。',
                'The latest remote response passed validation.',
            ),
            entry(
                'load-error',
                'unknown',
                '读取失败，不含已取消的请求。',
                'Loading failed, excluding aborted requests.',
            ),
            entry(
                'edit-start',
                'GridChange<T>',
                '新增、编辑或删除进入草稿。',
                'An insert, update or removal was staged.',
            ),
            entry('edit-cancel', '—', '已撤销草稿。', 'A draft was discarded.'),
            entry(
                'saved',
                'SaveResult<T> & { ok: true }',
                '保存完成，远程表格随后刷新。',
                'Changes committed. Remote grids then reload.',
            ),
            entry('save-error', 'GridIssue<T>[]', '校验失败或保存被拒绝。', 'Validation or commit failed.'),
            entry('export-error', 'unknown', '无法导出指定范围。', 'The requested export failed.'),
        ],
        slots: [
            entry(
                'default',
                'PrismDataGridColumn',
                '声明式列，不能同时传 columns。',
                'Declare columns instead of passing columns.',
            ),
            entry(
                'toolbar',
                '{ query, selectedKeys, reload }',
                '在搜索框前添加操作。',
                'Add actions before the search input.',
            ),
            entry('header', '{ column }', '自定义表头文字。', 'Customize column headers.'),
            entry(
                'cell / [cellSlot]',
                '{ row, key, column, value, text }',
                '列专属插槽优先，text 为格式化结果。',
                'Named column slots take priority. text is the formatted value.',
            ),
            entry(
                'editor',
                '{ column, draft, value, disabled, error, setValue }',
                '用 setValue 更新字段，不直接修改草稿。',
                'Write through setValue instead of mutating the draft.',
            ),
            entry(
                'detail',
                '{ row, key }',
                '提供此插槽即显示详情展开按钮。',
                'Provide a detail slot to enable expansion.',
            ),
            entry('summary', '{ summaries, total }', '按汇总 ID 读取结果。', 'Read aggregate values by summary ID.'),
            entry('loading', '—', '远程读取中。', 'Loading remote data.'),
            entry('empty', '—', '暂无数据或无匹配项。', 'No rows or no matches.'),
            entry('error', '{ error, retry }', '自定义错误与重试操作。', 'Customize the error and retry action.'),
        ],
        methods: [
            entry(
                'reload',
                '() => void | Promise<void>',
                '重读远程页，有草稿时先确认。',
                'Reload remote data after confirming any draft loss.',
            ),
            entry(
                'clearFilters',
                '() => void',
                '清空搜索和筛选并返回首页。',
                'Clear search and filters and return to page one.',
            ),
            entry('clearSelection', '() => void', '清空所有已选键。', 'Clear selection across pages.'),
            entry('resetColumns', '() => void', '恢复初始布局。', 'Reset the column layout.'),
            entry(
                'startEdit',
                '(key: RowKey, columnId?: string) => void',
                '编辑当前页的记录或单元格。',
                'Edit a row or cell on this page.',
            ),
            entry(
                'addRow',
                '(seed?: Partial<T>) => void',
                '用初始值创建草稿。',
                'Start an insert draft with initial values.',
            ),
            entry(
                'removeRow',
                '(key: RowKey) => void',
                '确认后删除；批量模式等待保存。',
                'Confirm removal. Batch mode waits for Save.',
            ),
            entry(
                'saveChanges',
                '() => Promise<boolean>',
                '校验并提交，返回是否成功。',
                'Validate and commit. Returns success.',
            ),
            entry('cancelChanges', '() => void', '放弃所有未提交的草稿。', 'Discard all pending drafts.'),
            entry(
                'hasDraft / isSaving',
                'readonly boolean',
                '实例上的草稿和保存状态，用于保护外部切换操作。',
                'Read draft and save state from the instance before changing modes or taking other external actions.',
            ),
            entry(
                'scrollToKey',
                '(key: RowKey) => Promise<boolean>',
                '定位并聚焦行。远程仅在当前页查找。',
                'Locate and focus a row. Remote lookup is page-local.',
            ),
            entry(
                'exportData',
                '(options: GridExportOptions) => boolean',
                '导出当前页、匹配全集或已选行。',
                'Export the page, filtered data or selected rows.',
            ),
        ],
        types: [
            entry(
                'RowKey',
                'string | number',
                '保持原始类型，数字 0 是有效键。',
                'Key types are preserved. Zero is valid.',
            ),
            entry(
                'GridColumn<T>',
                '{ id, title, field?, value?, format?, cellSlot?, … }',
                '用 field 绑定字段或 value 计算值。sortable、searchable、filterable 独立开启。',
                'Bind a field or compute a value. Enable sortable, searchable and filterable independently.',
            ),
            entry(
                'GridColumnState',
                "{ id, width?, visible?, fixed?: 'left' | 'right' | null }",
                '数组顺序为显示顺序；null 取消固定。',
                'Array order determines position; null unpins.',
            ),
            entry(
                'GridQuery',
                '{ page, pageSize, search, filter?, sort, groupBy }',
                '用 createQuery 补齐默认项，排序和分组按数组优先级。',
                'Use createQuery for defaults. Array order defines sort and group priority.',
            ),
            entry(
                'GridFilter',
                '{ column, op, … } | { op, items }',
                '比较、包含、集合、区间或空值条件可用 and / or 组合。',
                'Combine comparisons, containment, sets, ranges or null checks with and / or.',
            ),
            entry(
                'SummarySpec',
                '{ id, column, op, scope }',
                '支持 count、sum、avg、min 和 max。',
                'Supports count, sum, avg, min and max.',
            ),
            entry(
                'GridLoad<T>',
                '(request: GridRequest, signal: AbortSignal) => Promise<GridResult<T>>',
                '请求包含 query、searchColumns、summaries。返回 rows、total 和所需的 summaries。',
                'Receives query, searchColumns and summaries. Return rows, total and required summaries.',
            ),
            entry(
                'GridEditing<T>',
                "{ mode: 'row' | 'cell' | 'popup' | 'batch', allowAdd?, allowUpdate?, allowDelete?, createRow? }",
                '列可指定 editor、required 和 validate。',
                'Columns can set editor, required and validate.',
            ),
            entry(
                'GridSave<T>',
                '(changes: GridChange<T>[], signal: AbortSignal) => Promise<SaveResult<T>>',
                '成功返回 inserted、updated、removed；失败返回 issues。',
                'Return inserted, updated and removed on success, or issues on failure.',
            ),
            entry(
                'GridVirtual',
                '{ height, rowHeight, overscan? }',
                'height 为数据行可视高度（像素），不含表头、边框与滚动条。默认上下各缓冲 4 行。',
                'Height is the visible data area in pixels, excluding the header, borders and scrollbar. Four buffer rows per side by default.',
            ),
            entry(
                'GridExportOptions',
                "{ scope: 'page' | 'filtered' | 'selected', columns?: string[], format?: 'csv' }",
                '远程仅导出当前页或全部已加载的选择。',
                'Remote exports require the current page or a fully loaded selection.',
            ),
        ],
    },
} satisfies Record<(typeof examples)[number]['id'], Example>;
