import type { PageCatalog, PublicPage } from '@prism/micro';

const groups = [
    { id: 'basics', title: '基础操作', titleEn: 'Basics', icon: 'grid', order: 10 },
    { id: 'fields', title: '数据录入', titleEn: 'Data entry', icon: 'tasks', order: 20 },
    { id: 'feedback', title: '反馈与展示', titleEn: 'Feedback & display', icon: 'message', order: 30 },
    { id: 'data', title: '数据展示', titleEn: 'Data display', icon: 'grid', order: 40 },
] as const;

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
    example('input', '输入框', 'Input', 'fields', 10, 'message'),
    example('number-input', '数字输入框', 'Number Input', 'fields', 20, 'plus'),
    example('select', '选择器', 'Select', 'fields', 30, 'down'),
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
    example('data-grid', '数据表格', 'Data Grid', 'data', 10, 'grid'),
] as const;

export const library = {
    defaultId: 'controls',
    groups,
    pages: [
        { id: 'controls', path: 'controls', title: '基础组件', titleEn: 'Controls', icon: 'grid', order: 10 },
        { id: 'icons', path: 'icons', title: '图标库', titleEn: 'Icons', icon: 'icons', order: 20 },
        ...examples,
    ],
} as const satisfies PageCatalog;
