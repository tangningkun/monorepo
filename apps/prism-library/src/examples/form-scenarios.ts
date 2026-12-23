export const formScenarios = {
    form: [
        {
            file: 'form-create-demo',
            title: '配置式新增',
            titleEn: 'Create from fields',
            description: '先尝试提交空标题，再填写任务名称。提交后可以查看包含未完成状态的快照。',
            descriptionEn:
                'Submit an empty title, then enter a task name. Inspect the snapshot including the unchecked state.',
        },
        {
            file: 'form-slot-demo',
            title: '插槽式编辑',
            titleEn: 'Edit with slots',
            description: '填写与上例相同的值并对比快照。切换记录后修改标题，再重置到新记录。',
            descriptionEn: 'Compare the same inputs with the first example. Switch records, edit the title and reset.',
        },
        {
            file: 'form-linked-demo',
            title: '交付地点联动',
            titleEn: 'Dependent options',
            description: '切换区域时旧城市只供核对。可模拟加载失败并重试，关闭现场交付则跳过地点校验。',
            descriptionEn:
                'Switch regions to reload cities. The prior city is read-only until verified. Simulate a failure and retry, or turn off on-site delivery to skip location validation.',
        },
        {
            file: 'form-validation-demo',
            title: '校验与失败重试',
            titleEn: 'Validate and retry',
            description: '测试名称查重和日期顺序。首次保存模拟网络失败，保留输入并允许重试。',
            descriptionEn:
                'Try duplicate names and reversed dates. The first save simulates a network failure and keeps your draft.',
        },
        {
            file: 'form-grid-demo',
            title: '任务管理',
            titleEn: 'Manage tasks',
            description: '新建一条任务，通过搜索或排序找到它。编辑后保存或取消，数据只保留在当前示例。',
            descriptionEn:
                'Create a task, search or sort to find it, then edit and save or cancel. Data stays in this example.',
        },
    ],
    drawer: [
        {
            file: 'drawer-edit-demo',
            title: '编辑任务',
            titleEn: 'Edit a task',
            description: '在右侧抽屉中修改草稿。保存才会更新任务。',
            descriptionEn: 'Edit a draft in the right drawer. Only saving updates the task.',
        },
        {
            file: 'drawer-left-demo',
            title: '左侧筛选',
            titleEn: 'Filter from the left',
            description: '切换筛选条件，按 Esc 关闭并回到触发按钮。',
            descriptionEn: 'Change the filter, then press Escape to return focus to the trigger.',
        },
        {
            file: 'drawer-guard-demo',
            title: '保护未保存的备注',
            titleEn: 'Protect unsaved notes',
            description: '输入后尝试点击遮罩、关闭按钮或按 Esc。继续编辑会回到输入框，放弃则清空并关闭。',
            descriptionEn:
                'Type a note and try the backdrop, close button or Escape. Keep editing returns to the input; discard clears and closes.',
        },
    ],
    message: [
        {
            file: 'message-success-demo',
            title: '保存成功',
            titleEn: 'Saved',
            description: '保存后消息停留三秒，鼠标停留时暂停计时。',
            descriptionEn: 'Save to show feedback for three seconds. Hover to pause.',
        },
        {
            file: 'message-error-demo',
            title: '手动关闭',
            titleEn: 'Manual dismissal',
            description: '错误消息持续显示，点击关闭按钮后可以再次触发。',
            descriptionEn: 'The error stays until dismissed. Trigger it again with the button.',
        },
        {
            file: 'message-info-demo',
            title: '消息内操作',
            titleEn: 'Inline action',
            description: '将消息标为已读后，父组件控制它是否再次显示。',
            descriptionEn: 'Mark the message as read, then reopen it from the parent.',
        },
    ],
    'radio-group': [
        {
            file: 'radio-group-types-demo',
            title: '区分键值类型',
            titleEn: 'Typed keys',
            description: '切换选项并观察键值及其类型。',
            descriptionEn: 'Select an option and inspect its value and type.',
        },
        {
            file: 'radio-group-disabled-demo',
            title: '纵向与禁用项',
            titleEn: 'Vertical and disabled',
            description: '聚焦选项后按方向键，跳过暂停的周期。',
            descriptionEn: 'Focus a radio and use the arrow keys to skip the paused option.',
        },
        {
            file: 'radio-group-readonly-demo',
            title: '只读状态',
            titleEn: 'Read-only mode',
            description: '解除只读后可以修改可见范围。',
            descriptionEn: 'Turn off read-only mode to update visibility.',
        },
    ],
    textarea: [
        {
            file: 'textarea-count-demo',
            title: '摘要与字数',
            titleEn: 'Character count',
            description: '支持中文输入、长度限制与一键清空。',
            descriptionEn: 'Compose text, check the limit and clear the field.',
        },
        {
            file: 'textarea-lines-demo',
            title: '多行清单',
            titleEn: 'Multiple lines',
            description: '按回车换行，空行不会计入清单。',
            descriptionEn: 'Press Enter for a new line. Empty lines are excluded.',
        },
        {
            file: 'textarea-readonly-demo',
            title: '只读与编辑',
            titleEn: 'Read and edit',
            description: '只读时可以聚焦和复制，解锁后可以继续编辑。',
            descriptionEn: 'Focus and copy while locked. Unlock to keep editing.',
        },
    ],
} as const;
