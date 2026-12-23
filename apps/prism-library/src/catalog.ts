import type { PageCatalog, PublicPage } from '@prism/micro';

const groups = [
    { id: 'basics', title: '基础操作', titleEn: 'Basics', icon: 'grid', order: 10 },
    { id: 'fields', title: '数据录入', titleEn: 'Data entry', icon: 'tasks', order: 20 },
    { id: 'feedback', title: '反馈与展示', titleEn: 'Feedback & display', icon: 'message', order: 30 },
    { id: 'data', title: '数据展示', titleEn: 'Data display', icon: 'grid', order: 40 },
    { id: 'navigation', title: '导航与操作', titleEn: 'Navigation & actions', icon: 'menu', order: 50 },
    { id: 'process', title: '状态与流程', titleEn: 'Status & workflow', icon: 'workflow', order: 60 },
    { id: 'templates', title: '企业页面模板', titleEn: 'Enterprise templates', icon: 'columns', order: 70 },
] as const;

/** 以稳定页面 ID 生成示例注册项，供构建清单和详情路由共同使用。 */
function example<Id extends string>(
    id: Id,
    title: string,
    titleEn: string,
    group: (typeof groups)[number]['id'],
    order: number,
    icon: string,
) {
    return { id, path: id, title, titleEn, group, order, icon } satisfies PublicPage;
}

export const examples = [
    example('button', '按钮', 'Button', 'basics', 10, 'plus'),
    example('tag', '标签', 'Tag', 'basics', 20, 'pin'),
    example('copy-text', '复制文本', 'Copy text', 'basics', 30, 'copy'),
    example('input', '输入框', 'Input', 'fields', 10, 'message'),
    example('number-input', '数字输入框', 'Number Input', 'fields', 20, 'plus'),
    example('select', '选择器', 'Select', 'fields', 30, 'down'),
    example('remote-select', '远程选项', 'Remote options', 'fields', 35, 'search'),
    example('date-picker', '日期选择器', 'Date Picker', 'fields', 40, 'calendar'),
    example('tree-select', '树选择器', 'Tree Select', 'fields', 50, 'mdi:layers-triple-outline'),
    example('cascader', '级联选择器', 'Cascader', 'fields', 60, 'right'),
    example('checkbox', '复选框', 'Checkbox', 'fields', 70, 'check'),
    example('switch', '开关', 'Switch', 'fields', 80, 'settings'),
    example('radio-group', '单选组', 'Radio Group', 'fields', 90, 'check'),
    example('textarea', '多行输入框', 'Textarea', 'fields', 100, 'message'),
    example('form', '表单', 'Form', 'fields', 110, 'tasks'),
    example('dialog', '对话框', 'Dialog', 'feedback', 10, 'message'),
    example('confirm-dialog', '确认对话框', 'Confirm Dialog', 'feedback', 20, 'error'),
    example('pagination', '分页', 'Pagination', 'feedback', 30, 'more'),
    example('loading', '加载状态', 'Loading', 'feedback', 40, 'refresh'),
    example('empty', '空状态', 'Empty', 'feedback', 50, 'mdi:database-outline'),
    example('drawer', '抽屉', 'Drawer', 'feedback', 60, 'right'),
    example('message', '消息提示', 'Message', 'feedback', 70, 'info'),
    example('alert', '警告提示', 'Alert', 'feedback', 80, 'warning'),
    example('skeleton', '骨架屏', 'Skeleton', 'feedback', 90, 'loader'),
    example('data-grid', '数据表格', 'Data Grid', 'data', 10, 'grid'),
    example('paged-query', '查询与分页', 'Queries & paging', 'data', 20, 'list-filter'),
    example('descriptions', '描述列表', 'Descriptions', 'data', 30, 'identity'),
    example('tree', '树形控件', 'Tree', 'data', 40, 'organization'),
    example('tabs', '标签页', 'Tabs', 'navigation', 10, 'columns'),
    example('breadcrumb', '面包屑', 'Breadcrumb', 'navigation', 20, 'right'),
    example('dropdown', '下拉菜单', 'Dropdown', 'navigation', 30, 'more'),
    example('tooltip', '文字提示', 'Tooltip', 'navigation', 40, 'help'),
    example('steps', '步骤条', 'Steps', 'process', 10, 'list-ordered'),
    example('timeline', '时间轴', 'Timeline', 'process', 20, 'history'),
    example('progress', '进度条', 'Progress', 'process', 30, 'activity'),
] as const;

export const templates = [
    example('template-crud', '增删改查', 'CRUD workspace', 'templates', 10, 'grid'),
    example('template-query', '高级查询', 'Advanced search', 'templates', 20, 'search'),
    example('template-tree-grid', '左树右表', 'Tree and table', 'templates', 30, 'organization'),
    example('template-master-detail', '主从表', 'Master and detail', 'templates', 40, 'columns'),
    example('template-wizard', '分步表单', 'Form wizard', 'templates', 50, 'list-ordered'),
    example('template-history', '详情与记录', 'Details and history', 'templates', 60, 'history'),
    example('template-permissions', '权限树', 'Permission tree', 'templates', 70, 'shield'),
    example('template-dashboard', '仪表盘', 'Dashboard', 'templates', 80, 'chart'),
] as const;

export const library = {
    defaultId: 'controls',
    groups,
    pages: [
        { id: 'controls', path: 'controls', title: '基础组件', titleEn: 'Controls', icon: 'grid', order: 10 },
        { id: 'icons', path: 'icons', title: '图标库', titleEn: 'Icons', icon: 'icons', order: 20 },
        ...examples,
        ...templates,
    ],
} as const satisfies PageCatalog;
