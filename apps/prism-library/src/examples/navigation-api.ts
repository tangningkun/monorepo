import { text, entry, type Example } from './api-helpers';

const OPEN = entry(
    'open',
    'boolean',
    '用 v-model:open 控制弹层显隐。',
    'Control visibility with v-model:open.',
    'false',
);
const OPEN_CHANGE = entry(
    'openChange',
    'open: boolean',
    '触发器请求打开或关闭。',
    'The trigger requested a visibility change.',
);
const CONTAINER = entry(
    'getPopupContainer',
    '(trigger: HTMLElement) => HTMLElement',
    '返回触发器附近的挂载节点，避免弹层脱离当前应用。',
    'Return a mount node near the trigger to keep the popup in the current app.',
    'document.body',
);
const TRIGGER = entry(
    'default',
    '—',
    '单个能接收鼠标与键盘事件的触发元素。',
    'One trigger element that accepts mouse and keyboard events.',
);

export const navigationApi = {
    tabs: {
        component: 'Tabs · TabPane',
        usage: text(
            '用稳定的 key 区分详情分区。按 Tab 移动焦点，按 Enter 或空格激活。activeKey 只管理页内状态，不与宿主标签或浏览器历史同步。',
            'Use stable keys for detail sections. Tab to a header and press Enter or Space to activate it. Keep activeKey local, separate from host tabs and browser history.',
        ),
        props: [
            entry(
                'activeKey',
                'string | number',
                '用 v-model:active-key 绑定当前面板。',
                'Bind the active pane with v-model:active-key.',
            ),
            entry(
                'defaultActiveKey',
                'string | number',
                '非受控模式的初始面板。',
                'Initial uncontrolled pane.',
                text('首个面板的 key', 'First pane key'),
            ),
            entry(
                'type',
                "'line' | 'card' | 'editable-card'",
                '外观；仅 editable-card 支持增删。',
                'Style. Only editable-card supports adding and removing panes.',
                "'line'",
            ),
            entry('tabBarGutter', 'number', '页签间距，单位为像素。', 'Gap between headers in pixels.'),
            entry(
                'destroyInactiveTabPane',
                'boolean',
                '离开面板时销毁其内容，不会清空父组件持有的草稿。',
                'Unmount inactive content without clearing drafts owned by the parent.',
                'false',
            ),
            entry(
                'locale',
                'TabsLocale',
                '设置新增、移除和溢出菜单的无障碍名称。',
                'Accessible labels for add, remove and overflow controls.',
            ),
            entry(
                'getPopupContainer',
                '(trigger?: HTMLElement) => HTMLElement',
                '指定溢出菜单的挂载节点。',
                'Choose where the overflow menu mounts.',
                'document.body',
            ),
            entry(
                'TabPane · key',
                'string | number',
                '面板唯一标识，类型需与 activeKey 一致。',
                'Unique pane key matching the type of activeKey.',
                text('必填', 'Required'),
            ),
            entry('TabPane · tab', 'string | VNode', '页签标题。', 'Tab label.'),
            entry('TabPane · disabled', 'boolean', '禁止选择此面板。', 'Prevent selecting this pane.', 'false'),
            entry(
                'TabPane · closable',
                'boolean',
                '可编辑卡片是否显示关闭按钮。',
                'Show the close button on editable cards.',
                'true',
            ),
        ],
        events: [
            entry('change', 'activeKey: string | number', '用户切换了面板。', 'The user switched panes.'),
            entry(
                'edit',
                "target: MouseEvent | KeyboardEvent | string | number, action: 'add' | 'remove'",
                '新增时提供事件，移除时提供目标 key。面板列表由调用方更新。',
                'Receives an event for add or a key for remove. The caller updates the pane list.',
            ),
        ],
        slots: [
            entry('default', '—', '按顺序放入 TabPane。', 'Ordered TabPane children.'),
            entry('TabPane · default', '—', '当前分区的内容。', 'Pane content.'),
            entry('TabPane · tab', '—', '自定义页签标题。', 'Custom tab label.'),
        ],
    },
    breadcrumb: {
        component: 'Breadcrumb · BreadcrumbItem',
        usage: text(
            '逐项放入 BreadcrumbItem，或提供 routes 和 itemRender。祖先项用链接或按钮，当前位置用 aria-current 标明，长路径可折叠中间层。',
            'Provide BreadcrumbItem children or combine routes with itemRender. Use links or buttons for ancestors, mark the current location with aria-current and collapse intermediate folders on long paths.',
        ),
        props: [
            entry('separator', 'string | VNode', '相邻层级的分隔符。', 'Separator between levels.', "'/'"),
            entry(
                'routes',
                'Route[]',
                '按根到当前项的顺序提供路径数据。',
                'Path data from the root to the current item.',
            ),
            entry('params', 'Record<string, string>', '替换路径中的参数。', 'Substitute route parameters.'),
            entry(
                'BreadcrumbItem · href',
                'string',
                '传入真实地址时将该项渲染为链接。',
                'Render the item as a link to the supplied URL.',
            ),
        ],
        events: [entry('BreadcrumbItem · click', 'event: MouseEvent', '点击路径项。', 'A path item was clicked.')],
        slots: [
            entry('default', '—', '未指定 routes 时放入路径项。', 'Path items when routes is omitted.'),
            entry('separator', '—', '可用图标替代文本分隔符。', 'Use an icon instead of a text separator.'),
            entry(
                'itemRender',
                '{ route, routes, params, paths }',
                '自定义数据驱动项，避免默认哈希链接改变页面地址。',
                'Customize each route instead of using the default hash links.',
            ),
            entry('BreadcrumbItem · default', '—', '路径名称或返回操作。', 'A path label or a return action.'),
        ],
        types: [
            entry(
                'Route',
                '{ path: string; breadcrumbName: string; children?: Omit<Route, "children">[] }',
                '单个路径项和可选的下拉子项。',
                'One path segment and optional dropdown children.',
            ),
        ],
    },
    dropdown: {
        component: 'Dropdown · Menu',
        usage: text(
            '用按钮触发 #overlay 中的菜单或筛选区。受控菜单选中后显式关闭；按 Esc 返回按钮，移出焦点或页面停用只收起弹层。',
            'Use a button to open a menu or filter panel in #overlay. Explicitly close a controlled menu after selection. Escape restores button focus; focus leaving or page deactivation only dismisses the popup.',
        ),
        props: [
            OPEN,
            entry(
                'trigger',
                'Trigger | Trigger[]',
                '触发方式；触屏和键盘建议使用 click 配合按钮。',
                'Prefer click on a button for touch and keyboard access.',
                "'hover'",
            ),
            entry(
                'placement',
                'string',
                '相对触发器的位置，如 bottomRight。',
                'Position relative to the trigger, such as bottomRight.',
                "'bottomLeft'",
            ),
            entry('disabled', 'boolean', '禁用触发器和弹层交互。', 'Disable the trigger and prevent opening.', 'false'),
            CONTAINER,
            entry(
                'destroyPopupOnHide',
                'boolean',
                '隐藏后销毁浮层内容，已确认的值保留在页面。',
                'Unmount hidden content. Keep committed values in the page.',
                'false',
            ),
            entry(
                'Menu · items',
                'ItemType[]',
                '用稳定的 key、label 和 disabled 声明菜单项。',
                'Define items using stable keys, labels and disabled states.',
            ),
        ],
        events: [
            OPEN_CHANGE,
            entry(
                'Menu · click',
                '{ key, keyPath, domEvent, ... }',
                '从 key 识别用户选择的命令。',
                'Identify the selected action by its key.',
            ),
        ],
        slots: [
            TRIGGER,
            entry('overlay', '—', '放入单个 Menu 或自定义操作面板。', 'One Menu or a custom action panel.'),
        ],
        types: [
            entry(
                'Trigger',
                "'click' | 'hover' | 'contextmenu'",
                '点击、悬停或右键。',
                'Click, hover or context menu.',
            ),
        ],
    },
    tooltip: {
        component: 'Tooltip',
        usage: text(
            '用简短文字补充图标或被截断的内容，不在提示内放置交互控件。禁用按钮可由可聚焦的外层触发提示；Esc 关闭时保留原焦点。',
            'Explain an icon or truncated text without placing interactive controls in the hint. A focusable element around a disabled button can trigger it. Escape dismisses the hint without moving focus.',
        ),
        props: [
            OPEN,
            entry('title', 'string | VNode', '提示内容。', 'Hint content.'),
            entry(
                'trigger',
                'TriggerType | TriggerType[]',
                '可组合 hover 与 focus；触屏也可使用 click。',
                'Combine hover and focus, or use click for touch.',
                "'hover'",
            ),
            entry('placement', 'TooltipPlacement', '相对触发器的位置。', 'Position relative to the trigger.', "'top'"),
            entry(
                'mouseEnterDelay / mouseLeaveDelay',
                'number',
                '悬停显示和移出隐藏前的延迟，单位为秒。',
                'Hover delay before showing or hiding, in seconds.',
                '0.1',
            ),
            entry(
                'autoAdjustOverflow',
                'boolean | AdjustOverflow',
                '空间不足时自动调整位置。',
                'Reposition when space is limited.',
                'true',
            ),
            CONTAINER,
            entry(
                'destroyTooltipOnHide',
                'boolean',
                '隐藏后销毁提示内容。',
                'Unmount hidden tooltip content.',
                'false',
            ),
            entry(
                'overlayStyle / overlayInnerStyle',
                'CSSProperties',
                '分别设置浮层宽度和内容换行等样式。',
                'Style the popup and its content separately, for example to limit width and wrap text.',
            ),
        ],
        events: [OPEN_CHANGE],
        slots: [TRIGGER, entry('title', '—', '自定义提示文字与排版。', 'Custom hint text and formatting.')],
        types: [
            entry(
                'TriggerType',
                "'hover' | 'focus' | 'click' | 'contextmenu'",
                '提示触发方式。',
                'Tooltip trigger mode.',
            ),
        ],
    },
} satisfies Record<string, Example>;
