import type { examples } from '../catalog';

function text(title: string, titleEn: string) {
    return { title, titleEn };
}

type Label = ReturnType<typeof text>;

function entry(name: string, type: string, zh: string, en: string, fallback?: string | Label) {
    return { name, type, ...text(zh, en), fallback };
}

type Entry = ReturnType<typeof entry>;
export interface Example {
    component: string;
    usage: Label;
    props: Entry[];
    events: Entry[];
    slots: Entry[];
    methods?: Entry[];
    types?: Entry[];
}

const REQUIRED = text('必填', 'Required');
const SIZE = entry('size', "'sm' | 'md' | 'lg'", '控件尺寸。', 'Control size.', "'md'");
const DISABLED = entry('disabled', 'boolean', '禁用控件。', 'Disable interaction.', 'false');
const PLACEHOLDER = entry('placeholder', 'string', '输入为空时的提示。', 'Hint shown when empty.');
const CLEAR = entry('clear', '—', '点击清空按钮时触发。', 'The clear button was activated.');
const OPEN_CHANGE = entry('open-change', 'visible: boolean', '面板打开或关闭。', 'The panel opened or closed.');
const AFFIX_SLOTS = [
    entry('prefix', '—', '输入内容前的图标或文字。', 'Icon or text before the input.'),
    entry('suffix', '—', '输入内容后的单位或提示。', 'Unit or hint after the input.'),
];
const FOCUS_METHOD = [entry('focus', '() => void', '通过组件引用聚焦控件。', 'Focus the control via a template ref.')];

function modelProps(type: string, initial: string | Label) {
    return [
        entry('modelValue', type, '通过 v-model 绑定当前值。', 'Bind the current value with v-model.', initial),
        entry(
            'defaultValue',
            type,
            '仅未传 modelValue 时用作初始值。',
            'Initial value when modelValue is omitted.',
            initial,
        ),
        DISABLED,
        entry('readonly', 'boolean', '允许聚焦，但不能修改值。', 'Keep focus available but prevent edits.', 'false'),
        type === 'boolean'
            ? entry(
                  'clearable',
                  'boolean',
                  '继承自通用参数，布尔控件不提供清空按钮。',
                  'Inherited prop; boolean controls have no clear button.',
                  'false',
              )
            : entry('clearable', 'boolean', '允许通过按钮清空当前值。', 'Offer a button to clear the value.', 'false'),
        SIZE,
    ];
}

function modelEvents(type: string) {
    return [
        entry(
            'update:modelValue',
            `value: ${type}`,
            '用户提交不同的值时更新绑定。',
            'Update the binding when the user commits a different value.',
        ),
        entry(
            'change',
            `value: ${type}`,
            '提交后触发，不响应外部赋值。',
            'Fires after a user change, not on external updates.',
        ),
        entry('focus', 'event: FocusEvent', '控件获得焦点。', 'The control gained focus.'),
        entry('blur', 'event: FocusEvent', '控件失去焦点。', 'The control lost focus.'),
    ];
}

const SELECTION = 'OptionKey | OptionKey[] | null';
const EMPTY_SELECTION = text('单选 null，多选 []', 'Single: null, multiple: []');
const OPTION_PROPS = [
    entry('options', 'readonly Option[]', '选项数据，用 value 作为键。', 'Options keyed by value.', REQUIRED),
    entry('multiple', 'boolean', '允许同时选择多项。', 'Allow multiple selections.', 'false'),
    entry(
        'placeholder',
        'string',
        '未选择时的提示。',
        'Hint when nothing is selected.',
        text('请选择', 'Select an option'),
    ),
];
const OPTION_TYPES = [
    entry('OptionKey', 'string | number', '键值可以是数字 0。', 'Zero is a valid key.'),
    entry(
        'Option',
        '{ value: OptionKey; label: string; labelEn?: string; disabled?: boolean; children?: readonly Option[]; leaf?: boolean }',
        '英文环境优先展示 labelEn，缺省时回退到 label。',
        'English uses labelEn when present and falls back to label.',
    ),
];
const HIERARCHY_PROPS = [
    ...OPTION_PROPS,
    entry(
        'loadChildren',
        'LoadChildren',
        '按需加载子节点。已知叶节点可标记 leaf: true。',
        'Load children on demand. Mark known leaves with leaf: true.',
    ),
];
const HIERARCHY_TYPES = [
    ...OPTION_TYPES,
    entry(
        'LoadChildren',
        '(option: Option, signal: AbortSignal) => Promise<readonly Option[]>',
        '返回该节点的子选项，支持取消请求。',
        'Return the child options and use the signal to handle cancellation.',
    ),
];
const LOAD_ERROR = entry(
    'load-error',
    'error: unknown, option: Option, path: OptionKey[]',
    '子节点加载失败，返回错误、节点及路径。',
    'A child request failed for this node and path.',
);
const EMPTY_SLOT = entry('empty', '—', '无可用数据时的内容。', 'Content when no options are available.');
const DIALOG_PROPS = [
    entry('open', 'boolean', '通过 v-model:open 控制显示状态。', 'Bind visibility with v-model:open.', 'false'),
    entry(
        'defaultOpen',
        'boolean',
        '仅未传 open 时决定是否初始打开。',
        'Initial visibility when open is omitted.',
        'false',
    ),
    entry(
        'closeLabel',
        'string',
        '关闭按钮的无障碍名称。',
        'Accessible name for the close button.',
        text('关闭对话框', 'Close dialog'),
    ),
];
const UPDATE_OPEN = entry('update:open', 'open: boolean', '请求更新显示状态。', 'Requests a visibility change.');

export const exampleApi: Readonly<Record<string, Example>> = {
    form: {
        component: 'SysUiForm · SysUiFormItem',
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
                '依赖变化时重新加载选项。',
                'Reload choices when dependencies change.',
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
                '{ control, model, errors }',
                '用 v-bind="control" 连接编辑器。自定义编辑器通过命名插槽替换。',
                'Bind control to an editor. Use a named slot for custom editors.',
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
            entry('focus', '(path) => void', '定位字段。', 'Focus a field.'),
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
        component: 'SysUiDrawer',
        usage: text(
            '用 v-model:open 控制抽屉。通过 beforeClose 保护草稿。',
            'Bind v-model:open and guard drafts with beforeClose.',
        ),
        props: [
            ...DIALOG_PROPS,
            entry('title', 'string', '抽屉标题。', 'Drawer heading.', REQUIRED),
            entry('placement', "'left' | 'right'", '展开方向。', 'Opening edge.', "'right'"),
            entry('width', 'number | string', '像素值或 CSS 宽度。', 'Pixels or CSS width.', '420'),
            entry('closeOnMask', 'boolean', '允许点击遮罩关闭。', 'Dismiss on backdrop click.', 'true'),
            entry(
                'beforeClose',
                '(reason) => boolean | Promise<boolean>',
                '返回 false 拒绝关闭。外部修改 open 跳过守卫。',
                'Veto dismissal with false. External changes bypass the guard.',
            ),
        ],
        events: [
            UPDATE_OPEN,
            entry('open / closed', '—', '打开或完成关闭。', 'Opened or closed.'),
            entry('close', 'DialogCloseReason', '关闭原因。', 'Dismissal reason.'),
            entry('close-error', 'unknown', '关闭守卫失败。', 'Guard failed.'),
        ],
        slots: [
            entry('default', '—', '正文。', 'Content.'),
            entry('header', '—', '自定义标题。', 'Custom title.'),
            entry('footer', '{ close }', '调用 close() 请求关闭。', 'Call close() to request dismissal.'),
        ],
    },
    message: {
        component: 'SysUiMessage',
        usage: text(
            '在操作旁展示反馈。设置 duration 为 0 时由用户或页面主动关闭。',
            'Show inline feedback. Use zero duration for manual dismissal.',
        ),
        props: [
            entry('open / defaultOpen', 'boolean', '当前或初始显示状态。', 'Current or initial visibility.', 'true'),
            entry(
                'tone',
                "'info' | 'success' | 'error'",
                '错误消息使用 alert 角色。',
                'Errors use the alert role.',
                "'info'",
            ),
            entry('duration', 'number', '自动关闭毫秒数。', 'Milliseconds before dismissal.', '3000'),
            entry('closable', 'boolean', '显示关闭按钮。', 'Show a close button.', 'true'),
        ],
        events: [UPDATE_OPEN, entry('close', "'button' | 'timeout' | 'deactivate'", '关闭来源。', 'Dismissal reason.')],
        slots: [entry('default', '—', '消息和操作。', 'Message and actions.')],
    },
    'radio-group': {
        component: 'SysUiRadioGroup · SysUiRadio',
        usage: text(
            '在组上绑定 v-model，每个选项使用唯一的 value。',
            'Bind v-model to the group and give each radio a distinct value.',
        ),
        props: [
            ...modelProps('OptionKey | null', 'null').filter((row) => row.name !== 'clearable'),
            entry('vertical', 'boolean', '纵向排列。', 'Stack vertically.', 'false'),
            entry('Radio · value', 'string | number', '选项键。', 'Option key.', REQUIRED),
            entry('Radio · disabled', 'boolean', '禁用单个选项。', 'Disable one option.', 'false'),
        ],
        events: modelEvents('OptionKey | null'),
        slots: [
            entry(
                'default',
                '—',
                '组内放入 SysUiRadio，选项内放入标签。',
                'Place radios in the group and labels in the radios.',
            ),
        ],
        methods: FOCUS_METHOD,
    },
    textarea: {
        component: 'SysUiTextarea',
        usage: text(
            '输入多行文本，回车换行。计数与浏览器长度限制保持一致。',
            'Enter inserts a line break. The counter follows the browser length limit.',
        ),
        props: [
            ...modelProps('string', "''"),
            PLACEHOLDER,
            entry('rows', 'number', '初始行数。', 'Initial rows.', '4'),
            entry('maxLength', 'number', '最大长度。', 'Maximum length.'),
            entry('showCount', 'boolean', '显示已输入长度。', 'Show character count.', 'false'),
        ],
        events: [
            ...modelEvents('string'),
            entry('input', 'string', '输入法确认后更新。', 'Update after composition ends.'),
            CLEAR,
        ],
        slots: [],
        methods: FOCUS_METHOD,
    },
    button: {
        component: 'SysUiButton',
        usage: text(
            '用 variant 区分主次操作，native-type 指定表单提交或重置。异步操作期间绑定 loading，避免重复提交。',
            'Set variant for emphasis and native-type for submit or reset actions. Bind loading while requests run to prevent duplicate clicks.',
        ),
        props: [
            entry(
                'variant',
                "'primary' | 'default' | 'danger' | 'text'",
                '按钮样式。',
                'Button appearance.',
                "'default'",
            ),
            entry(
                'nativeType',
                "'button' | 'submit' | 'reset'",
                '原生按钮的 type，用于表单操作。',
                'Native button type for form actions.',
                "'button'",
            ),
            entry(
                'loading',
                'boolean',
                '显示加载指示器并禁用按钮。',
                'Replace the icon with a spinner and disable the button.',
                'false',
            ),
            DISABLED,
            SIZE,
        ],
        events: [entry('click', 'event: MouseEvent', '按钮被激活时触发。', 'The button was activated.')],
        slots: [
            entry('default', '—', '按钮内容。', 'Button content.'),
            entry('icon', '—', '文字前的图标。', 'Leading icon.'),
        ],
    },
    input: {
        component: 'SysUiInput',
        usage: text(
            '用 v-model 记录输入，监听 enter 提交搜索、blur 触发校验。可切换密码可见性，或在解除只读后调用 focus。',
            'Bind text with v-model. Handle enter to search or blur to validate. Toggle password visibility or call focus after unlocking the field.',
        ),
        props: [
            ...modelProps('string', "''"),
            entry('type', "'text' | 'password' | 'search'", '原生输入框类型。', 'Native input type.', "'text'"),
            PLACEHOLDER,
            entry('maxLength', 'number', '允许输入的最大长度。', 'Maximum text length.'),
        ],
        events: [
            ...modelEvents('string'),
            entry(
                'input',
                'text: string',
                '输入值改变时触发，输入法组词结束后再提交。',
                'Reports edited text after any input method composition ends.',
            ),
            entry(
                'enter',
                'event: KeyboardEvent',
                '未在组词时按下 Enter。',
                'Enter was pressed outside text composition.',
            ),
            CLEAR,
        ],
        slots: AFFIX_SLOTS,
        methods: FOCUS_METHOD,
    },
    'number-input': {
        component: 'SysUiNumberInput',
        usage: text(
            '用 min、max 和 step 约束工时、折扣或数量。按 Enter 或移出焦点提交，↑ ↓ 步进，Esc 撤销草稿；用已提交值计算总价。',
            'Set min, max and step for hours, discounts or quantities. Commit with Enter or blur, step with ↑ ↓, cancel with Esc and calculate totals from committed values.',
        ),
        props: [
            ...modelProps('number | null', 'null'),
            PLACEHOLDER,
            entry('min', 'number', '允许的最小值，包含边界。', 'Inclusive lower bound.'),
            entry('max', 'number', '允许的最大值，包含边界。', 'Inclusive upper bound.'),
            entry('step', 'number', '方向键增减的正数步长。', 'Positive increment for arrow keys.', '1'),
            entry(
                'precision',
                'number',
                '提交时保留的小数位数，限制在 0–100。',
                'Round committed values to this many decimal places, clamped to 0–100.',
            ),
        ],
        events: [
            ...modelEvents('number | null'),
            entry(
                'invalid',
                'text: string',
                '文本非法或越界时保留草稿，模型不变。',
                'Invalid or out-of-range text stays in the field without changing the model.',
            ),
            CLEAR,
        ],
        slots: AFFIX_SLOTS,
        methods: FOCUS_METHOD,
    },
    select: {
        component: 'SysUiSelect',
        usage: text(
            '传入 options，单选和多选默认可输入中英文名称或键值搜索。数值 0 与未选择的 null 不同。可自定义选项和空结果，异步刷新时用 loading 暂停选择。',
            'Search Chinese or English labels and keys by default in single or multiple mode. Zero is distinct from null. Customize options and empty results, and use loading while refreshing data.',
        ),
        props: [
            ...modelProps(SELECTION, EMPTY_SELECTION),
            ...OPTION_PROPS,
            entry(
                'searchable',
                'boolean',
                '单选、多选默认支持按中文名、英文名或键值模糊搜索，不区分大小写。清空关键词不会取消选择。',
                'Search Chinese and English labels or keys, case-insensitively. Clearing search keeps your selection.',
                'true',
            ),
            entry(
                'loading',
                'boolean',
                '显示加载状态，暂停选择。',
                'Show a loading state and prevent selection.',
                'false',
            ),
        ],
        events: [
            ...modelEvents(SELECTION),
            entry('search', 'text: string', '用户修改搜索词。', 'The user edited the search query.'),
            OPEN_CHANGE,
            CLEAR,
        ],
        slots: [
            entry('option', '{ option, label, selected }', '自定义选项内容。', 'Customize an option.'),
            entry('empty', '—', '没有匹配项时的内容。', 'Content when no options match.'),
        ],
        methods: FOCUS_METHOD,
        types: OPTION_TYPES,
    },
    'date-picker': {
        component: 'SysUiDatePicker',
        usage: text(
            '用 range 选择起止日，或联动两个日期框限制可选范围。可标记截止日、预设报表周期，用方向键移动日期、Page Up / Down 切月。',
            'Use range for intervals or link two pickers to constrain dates. Mark deadlines, preset reporting periods and navigate with arrows and Page Up / Down.',
        ),
        props: [
            ...modelProps('DateValue', 'null'),
            entry(
                'range',
                'boolean',
                '开启区间选择，选完第二个日期才提交。',
                'In range mode, commit only after the second date.',
                'false',
            ),
            entry('min', 'string', '可选的最早日期。', 'Earliest allowed date.', '0001-01-01'),
            entry('max', 'string', '可选的最晚日期。', 'Latest allowed date.', '9999-12-31'),
            entry(
                'placeholder',
                'string',
                '未选择日期时的提示。',
                'Hint when no date is selected.',
                text('选择日期 / 选择日期范围', 'Select date / Select date range'),
            ),
        ],
        events: [...modelEvents('DateValue'), OPEN_CHANGE, CLEAR],
        slots: [
            entry(
                'day',
                '{ date, day, today, outside, disabled, selected, inRange }',
                '自定义日期单元格。',
                'Render a calendar cell.',
            ),
            entry(
                'footer',
                '{ start, today, select, close }',
                '可调用 select(date) 选择日期或 close() 关闭面板。',
                'Call select(date) to pick a day or close() to dismiss the calendar.',
            ),
        ],
        methods: FOCUS_METHOD,
        types: [
            entry(
                'DateValue',
                'string | [string, string] | null',
                '使用 YYYY-MM-DD 格式的日期或日期对，清空后为 null。',
                'A YYYY-MM-DD date or pair of dates, or null when cleared.',
            ),
        ],
    },
    'tree-select': {
        component: 'SysUiTreeSelect',
        usage: text(
            '每个节点使用唯一键。多选用 checkStrictly 切换独立选择或联动已加载的子节点。目录可限制写入权限，子节点可按需加载并在失败后重试。',
            'Give each node a unique key. Use checkStrictly for independent or linked selection of loaded nodes. Restrict writable folders or load children on demand with retries.',
        ),
        props: [
            ...modelProps('TreeSelectValue', EMPTY_SELECTION),
            ...HIERARCHY_PROPS,
            entry(
                'checkStrictly',
                'boolean',
                '父子独立选择。多选时设为 false 可联动已加载且可用的节点。',
                'Select independently. Set to false in multiple mode to link enabled, loaded nodes.',
                'true',
            ),
        ],
        events: [
            ...modelEvents('TreeSelectValue'),
            OPEN_CHANGE,
            entry(
                'expand',
                'option: Option, expanded: boolean, path: OptionKey[]',
                '用户展开或收起节点。',
                'The user expanded or collapsed a node.',
            ),
            LOAD_ERROR,
            CLEAR,
        ],
        slots: [
            entry(
                'node',
                '{ option, node, path, expanded, selected, indeterminate, loading, label }',
                '自定义节点内容。',
                'Customize a tree node.',
            ),
            EMPTY_SLOT,
        ],
        methods: FOCUS_METHOD,
        types: [
            entry(
                'TreeSelectValue',
                SELECTION,
                '单选绑定键，多选绑定键数组。',
                'A single key or an array of keys in multiple mode.',
            ),
            ...HIERARCHY_TYPES,
        ],
    },
    cascader: {
        component: 'SysUiCascader',
        usage: text(
            '用 children 定义层级或按需加载。浏览父级不代表选中，选择叶节点才提交完整路径；多选可跨父级，同一层可禁用无库存的规格。',
            'Supply children or load them on demand. Browsing parents does not commit a path. Select leaves across branches in multiple mode and disable unavailable variants.',
        ),
        props: [...modelProps('CascaderValue', '[]'), ...HIERARCHY_PROPS],
        events: [
            ...modelEvents('CascaderValue'),
            OPEN_CHANGE,
            entry(
                'path-change',
                'path: OptionKey[]',
                '导航路径变化，尚未选到叶节点时也会触发。',
                'Reports path navigation even before a leaf is selected.',
            ),
            LOAD_ERROR,
            CLEAR,
        ],
        slots: [
            entry(
                'option',
                '{ option, path, selected, expanded, loading, label }',
                '自定义各列中的选项。',
                'Customize an option in a column.',
            ),
            EMPTY_SLOT,
        ],
        methods: FOCUS_METHOD,
        types: [
            entry(
                'CascaderValue',
                'OptionKey[] | OptionKey[][]',
                '单选为一条完整路径，多选为路径数组。',
                'One complete path or an array of paths in multiple mode.',
            ),
            ...HIERARCHY_TYPES,
        ],
    },
    checkbox: {
        component: 'SysUiCheckbox',
        usage: text(
            '用可写计算属性绑定全选状态，indeterminate 显示半选。可据勾选值控制提交按钮，或在达到报名上限后禁用未选项。',
            'Bind Select all to a writable computed value and show mixed selection with indeterminate. Gate submission or disable unchecked options when the limit is reached.',
        ),
        props: [
            ...modelProps('boolean', 'false'),
            entry(
                'indeterminate',
                'boolean',
                '显示半选状态，不改变绑定的布尔值。',
                'Show a mixed state without changing the boolean value.',
                'false',
            ),
        ],
        events: modelEvents('boolean'),
        slots: [entry('default', '—', '复选框标签。', 'Checkbox label.')],
        methods: FOCUS_METHOD,
    },
    switch: {
        component: 'SysUiSwitch',
        usage: text(
            '用 v-model 绑定布尔值，checked 和 unchecked 插槽标注状态。远程保存成功后再回写，暂时禁用关联开关时保留原偏好。',
            'Bind a boolean with v-model and label states with checked and unchecked. Commit after saving and preserve dependent preferences while disabled.',
        ),
        props: [
            ...modelProps('boolean', 'false'),
            entry('loading', 'boolean', '显示加载指示器，暂停切换。', 'Show a spinner and prevent toggling.', 'false'),
        ],
        events: modelEvents('boolean'),
        slots: [
            entry('default', '—', '开关标签。', 'Switch label.'),
            entry('checked', '—', '打开时的图标。', 'Icon in the on state.'),
            entry('unchecked', '—', '关闭时的图标。', 'Icon in the off state.'),
        ],
        methods: FOCUS_METHOD,
    },
    tag: {
        component: 'SysUiTag',
        usage: text(
            '用 tone 和文字区分类别或审核状态。开启 closable 后监听 close 更新列表，输入关键词时可先去重再加入标签。',
            'Use tone and text to identify categories or approval stages. Handle close to update a closable list and deduplicate new keywords before adding them.',
        ),
        props: [
            entry(
                'tone',
                "'neutral' | 'primary' | 'success' | 'warning' | 'danger'",
                '标签色调。',
                'Semantic color.',
                "'neutral'",
            ),
            SIZE,
            entry('closable', 'boolean', '显示关闭按钮。', 'Show the close button.', 'false'),
        ],
        events: [
            entry(
                'close',
                '—',
                '请求关闭，是否移除由父组件决定。',
                'Requests removal; the parent decides whether to remove the tag.',
            ),
        ],
        slots: [
            entry('default', '—', '标签内容。', 'Tag content.'),
            entry('icon', '—', '文字前的图标。', 'Leading icon.'),
        ],
    },
    dialog: {
        component: 'SysUiDialog',
        usage: text(
            '用 v-model:open 控制显示，打开时初始化草稿，beforeClose 保护未保存的内容。可定制底部按钮、分步操作或嵌套帮助弹窗。',
            'Control visibility with v-model:open, initialize drafts on open and guard changes with beforeClose. Customize the footer, build a wizard or nest a help dialog.',
        ),
        props: [
            ...DIALOG_PROPS,
            entry('title', 'string', '对话框标题。', 'Dialog title.', REQUIRED),
            entry(
                'width',
                'number | string',
                '数字按像素计算，也可以传 CSS 宽度。',
                'Width in pixels or a CSS width.',
                '480',
            ),
            entry('closeOnMask', 'boolean', '允许点击遮罩关闭。', 'Allow backdrop clicks to dismiss.', 'true'),
            entry(
                'beforeClose',
                '(reason: DialogCloseReason) => boolean | Promise<boolean>',
                '返回 false 阻止内部关闭请求。外部直接修改 open 不经过该回调。',
                'Return false to veto dismissal. External open changes bypass this guard.',
            ),
        ],
        events: [
            UPDATE_OPEN,
            entry('open', '—', '对话框已打开。', 'The dialog opened.'),
            entry(
                'close',
                'reason: DialogCloseReason',
                '对话框关闭并报告原因。',
                'The dialog closed for the given reason.',
            ),
            entry('closed', '—', '在 close 之后触发。', 'Fires after close.'),
            entry(
                'close-error',
                'error: unknown',
                'beforeClose 抛错或拒绝时触发。',
                'The beforeClose guard threw or rejected.',
            ),
        ],
        slots: [
            entry('header', '—', '替换标题内容。', 'Override the title.'),
            entry('default', '—', '对话框正文。', 'Dialog body.'),
            entry(
                'footer',
                '{ close }',
                '底部操作区，调用 close() 发起关闭请求。',
                'Footer actions. Call close() to request dismissal.',
            ),
        ],
        types: [
            entry(
                'DialogCloseReason',
                "'escape' | 'mask' | 'button' | 'external'",
                '分别表示 Esc、遮罩、关闭按钮或底部 close()、外部更新。',
                'Esc, backdrop, close button or footer close(), or an external update.',
            ),
        ],
    },
    'confirm-dialog': {
        component: 'SysUiConfirmDialog',
        usage: text(
            '用 v-model:open 发起确认，展示受影响的数据或要求输入名称核对。异步操作传给 confirmAction，处理取消信号与失败重试，成功后才更新列表。',
            'Open with v-model:open. Show affected data or ask for a name. Pass async work to confirmAction, handle cancellation and retries, and update the list only on success.',
        ),
        props: [
            ...DIALOG_PROPS,
            entry('title', 'string', '确认窗口标题。', 'Confirmation title.', text('确认操作', 'Confirm action')),
            entry('message', 'string', '需要确认的操作说明。', 'Explanation of the action.'),
            entry('confirmText', 'string', '确认按钮文字。', 'Confirmation label.', text('确认', 'Confirm')),
            entry('cancelText', 'string', '取消按钮文字。', 'Cancellation label.', text('取消', 'Cancel')),
            entry(
                'confirmAction',
                '(signal: AbortSignal) => void | Promise<void>',
                '执行时禁止重复提交。外部关闭、停用或卸载时发送取消信号。',
                'Prevent duplicate submissions while running. The signal aborts on external close, deactivation or unmount.',
            ),
        ],
        events: [
            UPDATE_OPEN,
            entry('confirm', '—', '确认操作成功，随后请求关闭。', 'Confirmation succeeded; a close request follows.'),
            entry('cancel', '—', '用户取消操作或主动关闭窗口。', 'The user canceled or dismissed the dialog.'),
            entry(
                'confirm-error',
                'error: unknown',
                '操作失败，窗口保持打开并显示错误。',
                'The action failed. The dialog stays open with an error.',
            ),
        ],
        slots: [
            entry('default', '—', '替换 message 内容。', 'Override the message.'),
            entry('icon', '—', '提示图标。', 'Message icon.'),
        ],
    },
    pagination: {
        component: 'SysUiPagination',
        usage: text(
            '传入 total，绑定页码与每页条数。切换容量回到首页，筛选后自动纠正越界页码。远程查询可从 change 一次读取两个参数。',
            'Supply total and bind page and page size. Resizing returns to page one and filtering corrects invalid pages. Read both values from change for remote queries.',
        ),
        props: [
            entry('total', 'number', '记录总数。', 'Total number of items.', REQUIRED),
            entry('page', 'number', '当前页码，从 1 开始。', 'Current page, starting at 1.', '1'),
            entry('pageSize', 'number', '每页条数。', 'Items per page.', '20'),
            entry('defaultPage', 'number', '未传 page 时的初始页码。', 'Initial page when page is omitted.', '1'),
            entry(
                'defaultPageSize',
                'number',
                '未传 pageSize 时的初始条数。',
                'Initial size when pageSize is omitted.',
                '20',
            ),
            entry(
                'pageSizes',
                'readonly number[]',
                '可选条数，传空数组隐藏选择器。',
                'Page size choices. Pass an empty array to hide the selector.',
                '[10, 20, 50, 100]',
            ),
            DISABLED,
            SIZE,
        ],
        events: [
            entry(
                'update:page',
                'page: number',
                '页码变化或自动纠正越界页码。',
                'Reports navigation and automatic corrections of out-of-range pages.',
            ),
            entry('update:pageSize', 'pageSize: number', '用户修改每页条数。', 'The user changed the page size.'),
            entry(
                'change',
                'state: { page: number; pageSize: number }',
                '用户操作后返回完整状态，自动纠正不触发。',
                'Reports both values after a user action, not an automatic correction.',
            ),
        ],
        slots: [entry('total', '{ total }', '自定义总数文案。', 'Customize the item count.')],
    },
    empty: {
        component: 'SysUiEmpty',
        usage: text(
            '用 description 说明暂无数据还是筛选无结果，通过 actions 提供创建首条记录、重置条件或尝试其他关键词的入口。',
            'Explain whether data is missing or a filter returned no matches. Use actions to create a first record, reset filters or suggest a different query.',
        ),
        props: [
            entry('description', 'string', '空状态说明。', 'Empty state description.', text('暂无数据', 'No data')),
            entry('compact', 'boolean', '缩小图标与留白。', 'Reduce icon size and spacing.', 'false'),
        ],
        events: [],
        slots: [
            entry('image', '—', '替换默认图标。', 'Override the illustration.'),
            entry('default', '—', '替换 description 内容。', 'Override the description.'),
            entry('actions', '—', '显示恢复或创建操作。', 'Offer recovery or creation actions.'),
        ],
    },
    loading: {
        component: 'SysUiLoading',
        usage: text(
            '用 active 控制状态，delay 避免短请求闪烁。需要暂停区域交互时开启 blocking，长任务可展示当前进度和暂停操作。',
            'Bind active and set delay to prevent flicker on short requests. Use blocking to pause interaction and show progress or pause controls for long tasks.',
        ),
        props: [
            entry('active', 'boolean', '是否正在加载。', 'Whether loading is active.', 'true'),
            entry(
                'delay',
                'number',
                '显示加载提示前等待的毫秒数。',
                'Milliseconds to wait before showing the indicator.',
                '0',
            ),
            entry('text', 'string', '加载提示文字。', 'Loading message.', text('加载中…', 'Loading…')),
            entry(
                'blocking',
                'boolean',
                '加载时立即禁止操作包裹内容，包括延迟期间。',
                'Block wrapped content immediately, including during the delay.',
                'false',
            ),
        ],
        events: [],
        slots: [
            entry(
                'default',
                '—',
                '包裹的内容；不传时只显示行内提示。',
                'Content under the overlay. Omit for a standalone indicator.',
            ),
            entry('indicator', '—', '替换默认旋转图标。', 'Replace the spinner.'),
        ],
    },
    'data-grid': {
        component: 'SysUiDataGrid',
        usage: text(
            '用 row-key 标识每条记录，传入本地 rows 或远程 load。列可用 columns 数组或 SysUiDataGridColumn 声明。按住 Shift 点击表头可追加排序；按需启用选择、分组、编辑、虚拟滚动与导出。',
            'Identify each row with row-key and supply either rows or load. Define columns with an array or SysUiDataGridColumn children. Shift-click headers to add sort keys. Opt into selection, groups, editing, virtual scrolling and CSV export.',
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
                'SysUiDataGridColumn',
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
                '高度单位为像素，默认额外渲染上下各 4 行。',
                'Heights in pixels. Four buffer rows on each side by default.',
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
