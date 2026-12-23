import { entry, text, type Example } from './api-helpers';

export const treeApi = {
    tree: {
        component: 'Tree',
        usage: text(
            '直接使用 Ant Design Vue 的 Tree。可用 @prism/ui 的 useTreeState 按完整路径计算树键和勾选状态。半选只表示部分子项已勾选，不代表授权。',
            'Use Tree from Ant Design Vue directly. The optional useTreeState helper from @prism/ui derives keys and checks from full paths. A partial check is a display state, not an access grant.',
        ),
        props: [
            entry(
                'treeData',
                'DataNode[]',
                '节点使用全树唯一的 key，标题和顺序不参与标识。',
                'Give every node a unique key independent of its title and position.',
            ),
            entry(
                'fieldNames',
                '{ title?, key?, children? }',
                '可将标题映射为 label 或 labelEn，切换语言不改变树键。',
                'Map the title to label or labelEn without changing keys.',
            ),
            entry(
                'selectedKeys',
                'Key[]',
                '用 v-model:selected-keys 绑定选中行，独立于勾选状态。',
                'Bind selected rows with v-model:selected-keys, separately from checks.',
            ),
            entry('expandedKeys', 'Key[]', '受控展开的节点键。', 'Control which branches are open.'),
            entry('checkable', 'boolean', '显示节点复选框。', 'Show checkboxes.', 'false'),
            entry(
                'checkStrictly',
                'boolean',
                '关闭内置父子联动。使用 useTreeState 时开启，避免重复联动。',
                'Disable built-in propagation. Enable this with useTreeState to avoid propagating twice.',
                'false',
            ),
            entry(
                'checkedKeys',
                'Key[] | { checked: Key[]; halfChecked: Key[] }',
                '受控勾选；独立模式可分别传全选和半选键。',
                'Control checks. In strict mode provide separate checked and half-checked keys.',
            ),
            entry(
                'disabled',
                'boolean',
                '禁用整棵树；也可在单个节点设置 disabled。',
                'Disable the tree or set disabled on individual nodes.',
                'false',
            ),
            entry(
                'loadData',
                '(node) => Promise<void>',
                '展开时请求子项；用 isLeaf 标记已知叶子。',
                'Load children on expansion. Mark known leaves with isLeaf.',
            ),
            entry(
                'loadedKeys',
                'Key[]',
                '只回填已完成的分支。失败或取消时收起未完成的分支，避免自动重试。',
                'Only include resolved nodes. Collapse incomplete branches on failure or cancellation to avoid automatic retries.',
            ),
        ],
        events: [
            entry('select', 'selectedKeys, info', '选中行变化。', 'Row selection changed.'),
            entry(
                'check',
                'checkedKeys, info',
                '使用 info.node.key 提出勾选变更，调用方决定是否回填。',
                'Use info.node.key to propose a change. The caller decides whether to apply it.',
            ),
            entry(
                'expand',
                'expandedKeys, info',
                '根据 info.expanded 处理展开或收起；收起时可取消对应加载。',
                'Use info.expanded to distinguish expansion from collapse and cancel pending work on collapse.',
            ),
        ],
        slots: [entry('title', 'node', '自定义节点标题。', 'Customize the node title.')],
        methods: [
            entry(
                'useTreeState',
                '(options: TreeStateOptions, onError?)',
                '在 setup 中传入响应式配置，返回 treeData、checkedKeys 及加载状态和操作。失败回调接收错误、选项和路径。',
                'Pass reactive options in setup to get treeData, checkedKeys and loading state and actions. The error callback receives the error, option and path.',
            ),
            entry(
                'toggle',
                '(key: Key) => OptionKey[][]',
                '返回候选完整路径，不修改 checkedPaths；回填后才改变勾选。',
                'Propose full paths without mutating checkedPaths. Only applied paths affect checks.',
            ),
            entry(
                'load / cancel',
                '(key) => Promise<void> / (key?) => void',
                '按键加载或重试，查看 loadingKeys、failedKeys、loadedKeys。取消分支及其后代，省略键则全部取消。',
                'Load or retry by key. Inspect loadingKeys, failedKeys and loadedKeys. Cancel a subtree or omit the key to cancel all.',
            ),
        ],
        types: [
            entry(
                'TreeStateOptions',
                '{ options, checkedPaths?, linked?, loadChildren?, disabled?, readonly? }',
                'options 为同级值唯一的 Option 数组。默认独立勾选，linked 开启后只联动已加载、可用的节点。',
                'Use Option arrays with unique sibling values. Checks are independent by default. Set linked to propagate through enabled, loaded nodes.',
            ),
            entry(
                'TreeBranch',
                '{ key, path, label, labelEn, children?, disabled, isLeaf }',
                '从数值或字符串路径生成稳定的字符串键，禁用状态沿路径传递。',
                'Stable string keys preserve numeric and string path segments. Disabled branches disable their descendants.',
            ),
            entry(
                'LoadChildren',
                '(option: Option, signal: AbortSignal) => Promise<readonly Option[]>',
                '传递取消信号；返回空数组即已知叶子。失败可重试，取消不报错。',
                'Forward the abort signal. An empty result marks a leaf. Failures can be retried; cancellation is silent.',
            ),
        ],
    },
} satisfies Record<string, Example>;
