import { text, entry, type Example } from './api-helpers';

export const feedbackApi = {
    descriptions: {
        component: 'Descriptions · DescriptionsItem',
        usage: text(
            '用 DescriptionsItem 配对标签和值。按断点设置列数；只替换缺失值，保留 0，并将布尔值译为“是”或“否”。',
            'Pair each label and value in a DescriptionsItem. Set columns by breakpoint. Replace only missing values, keep zero and translate booleans to Yes or No.',
        ),
        props: [
            entry('title / extra', 'string | VNode', '标题和标题旁的操作。', 'Title and actions beside it.'),
            entry(
                'column',
                'number | Partial<Record<Breakpoint, number>>',
                '每行的字段数，可按屏幕宽度设置。',
                'Fields per row, optionally set by screen width.',
                text('xs 为 1，sm 为 2，md 及以上为 3', '1 at xs, 2 at sm, 3 from md up'),
            ),
            entry(
                'layout',
                "'horizontal' | 'vertical'",
                '标签在值的左侧或上方。',
                'Place labels beside or above values.',
                "'horizontal'",
            ),
            entry('bordered', 'boolean', '显示表格边框。', 'Show table borders.', 'false'),
            entry('size', "'default' | 'middle' | 'small'", '调整单元格间距。', 'Adjust cell spacing.', "'default'"),
            entry(
                'colon',
                'boolean',
                '无边框时在标签后显示冒号。',
                'Add a colon to labels in the borderless layout.',
                'true',
            ),
            entry(
                'labelStyle / contentStyle',
                'CSSProperties',
                '设置标签或内容的样式，单项可覆盖。',
                'Style labels or values. Individual items can override these styles.',
            ),
            entry('DescriptionsItem · label', 'string | VNode', '字段标签。', 'Field label.'),
            entry(
                'DescriptionsItem · span',
                'number',
                '字段占用的列数，不能超过当前行的剩余列数。',
                'Columns occupied by the field. Do not exceed the remaining columns in the row.',
                '1',
            ),
        ],
        events: [],
        slots: [
            entry(
                'default',
                '—',
                '按展示顺序放置 DescriptionsItem。',
                'List DescriptionsItem components in display order.',
            ),
            entry('title / extra', '—', '自定义标题和附加操作。', 'Customize the title and actions.'),
            entry(
                'DescriptionsItem · label / default',
                '—',
                '分别渲染标签和字段值。',
                'Render the field label and value respectively.',
            ),
        ],
    },
    alert: {
        component: 'Alert',
        usage: text(
            '用页内提示说明持续存在的问题，在 action 插槽提供重试等操作。默认 role 为 alert，非紧急提示可改用 status。',
            'Explain persistent problems inline and offer a retry or another action in the action slot. The default role is alert. Use status for non-urgent updates.',
        ),
        props: [
            entry('message / description', 'string | VNode', '提示标题和补充说明。', 'Summary and supporting details.'),
            entry(
                'type',
                "'success' | 'info' | 'warning' | 'error'",
                '提示类型。',
                'Severity of the message.',
                text('普通为 info，横幅为 warning', 'info, or warning for banners'),
            ),
            entry('banner', 'boolean', '使用无边框横幅。', 'Use a borderless banner.', 'false'),
            entry(
                'showIcon',
                'boolean',
                '显示类型图标。',
                'Show the status icon.',
                text('仅横幅默认显示', 'true for banners, false otherwise'),
            ),
            entry('icon / closeIcon', 'VNode', '自定义提示和关闭图标。', 'Customize the status and close icons.'),
            entry('closable', 'boolean', '提供关闭按钮。', 'Show a dismiss button.', 'false'),
            entry(
                'closeText',
                'string | VNode',
                '替换关闭图标并启用关闭按钮。',
                'Replace the close icon with text and enable dismissal.',
            ),
            entry('afterClose', '() => void', '关闭动画结束后调用。', 'Called once the closing transition ends.'),
        ],
        events: [
            entry('close', 'event: MouseEvent', '点击关闭按钮时触发。', 'Fires when the dismiss button is clicked.'),
        ],
        slots: [
            entry('message / description', '—', '自定义标题和说明。', 'Customize the summary and details.'),
            entry('action', '—', '放置与提示相关的操作。', 'Provide actions related to the message.'),
            entry(
                'icon / closeIcon / closeText',
                '—',
                '自定义状态图标、关闭图标或关闭文字。',
                'Customize the status icon, close icon or dismiss text.',
            ),
        ],
    },
    skeleton: {
        component: 'Skeleton',
        usage: text(
            '只在首次读取且没有旧内容时显示骨架。用 aria-busy 标记读取区域，在区域外播报进度；刷新时保留旧内容。',
            'Show a skeleton only during a first read with no previous content. Mark the region with aria-busy and announce progress outside it. Keep existing content during refreshes.',
        ),
        props: [
            entry(
                'loading',
                'boolean',
                '传 false 显示默认插槽，省略时显示骨架。',
                'Pass false to show the default slot. Omit to show the skeleton.',
                'true',
            ),
            entry(
                'active',
                'boolean',
                '启用渐变动画，用户偏好减少动画时应关闭。',
                'Animate the gradient. Keep it off for users who prefer reduced motion.',
                'false',
            ),
            entry(
                'avatar',
                "boolean | { shape?: 'circle' | 'square'; size?: 'small' | 'default' | 'large' | number }",
                '显示头像占位并设置形状和尺寸。',
                'Show an avatar placeholder with a custom shape and size.',
                'false',
            ),
            entry(
                'title',
                'boolean | { width?: number | string }',
                '显示标题占位，可设置像素数或百分比。',
                'Set the title width in pixels or as a percentage.',
                'true',
            ),
            entry(
                'paragraph',
                'boolean | { rows?: number; width?: number | string | (number | string)[] }',
                '设置正文行数和宽度。单个宽度用于末行，数组按行指定。',
                'Set the row count and widths. A single width applies to the last row; an array sets each row.',
                'true',
            ),
            entry(
                'round',
                'boolean',
                '标题和正文占位使用圆角端点。',
                'Round the ends of title and paragraph placeholders.',
                'false',
            ),
        ],
        events: [],
        slots: [
            entry(
                'default',
                '—',
                'loading 为 false 时展示的实际内容。',
                'Actual content rendered when loading is false.',
            ),
        ],
    },
} satisfies Record<string, Example>;
