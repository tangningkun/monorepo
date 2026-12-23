export const navigationScenarios = {
    tabs: [
        {
            file: 'tabs-profile-demo',
            title: '成员详情分区',
            titleEn: 'Member details',
            description:
                '聚焦“基本资料”，按 → 跳过无权查看的审计记录，按 Enter 进入通知设置。更改订阅后回到资料页核对。',
            descriptionEn:
                'Focus Profile, press → to skip the restricted audit log and Enter to open Notifications. Change the subscription and check Profile again.',
        },
        {
            file: 'tabs-drafts-demo',
            title: '并排编辑草稿',
            titleEn: 'Edit multiple drafts',
            description: '用加号新建草稿，分别输入内容。关闭当前草稿会回到左侧草稿，第一份始终保留。',
            descriptionEn:
                'Add drafts with the plus button and type in each one. Closing the active draft selects its left neighbor. The first draft stays open.',
        },
        {
            file: 'tabs-notes-demo',
            title: '临时复核笔记',
            titleEn: 'Temporary review notes',
            description: '写下笔记，切到订单明细再返回。取消勾选“保留笔记”后重复操作，比较离开面板时的清理效果。',
            descriptionEn:
                'Write a note, switch to Order items and return. Clear Keep notes and repeat to see the editor reset when you leave its panel.',
        },
    ],
    breadcrumb: [
        {
            file: 'breadcrumb-folders-demo',
            title: '浏览团队文件夹',
            titleEn: 'Browse team folders',
            description: '从路径返回“设计资料”，再进入另一个文件夹。当前目录只显示名称，不能重复进入。',
            descriptionEn:
                'Use the path to return to Design, then enter a different folder. The current folder is a label, not a link.',
        },
        {
            file: 'breadcrumb-results-demo',
            title: '返回筛选结果',
            titleEn: 'Return to filtered results',
            description: '输入 PM 筛选成员，打开一份资料。通过面包屑返回列表，搜索词和匹配结果都会保留。',
            descriptionEn:
                'Filter members by PM and open a profile. Use the breadcrumb to return to the same query and matches.',
        },
        {
            file: 'breadcrumb-path-demo',
            title: '展开长路径',
            titleEn: 'Expand a deep path',
            description: '展开归档文件的中间目录，核对完整来源，再收起。窄屏下长文件名会自动换行。',
            descriptionEn:
                'Reveal the intermediate folders to verify the archive location, then collapse them. Long filenames wrap on narrow screens.',
        },
    ],
    dropdown: [
        {
            file: 'dropdown-actions-demo',
            title: '任务行操作',
            titleEn: 'Task row actions',
            description:
                '按 Enter 打开菜单，用 ↑ ↓ 跳过禁用项。先标记完成，再打开菜单归档。按 Esc 取消并返回操作按钮。',
            descriptionEn:
                'Press Enter to open the menu and ↑ or ↓ to skip disabled items. Complete the task before archiving it. Escape returns focus to the action button.',
        },
        {
            file: 'dropdown-filter-demo',
            title: '组合筛选收件箱',
            titleEn: 'Combine inbox filters',
            description: '打开面板，按 Tab 进入筛选项，组合“仅未读”和“仅星标”。结果即时更新，收起面板不会丢失筛选。',
            descriptionEn:
                'Open the panel and Tab into the filters. Combine Unread only and Starred only. Results update immediately and persist when the panel closes.',
        },
        {
            file: 'dropdown-batch-demo',
            title: '批量分配负责人',
            titleEn: 'Assign an owner in bulk',
            description:
                '勾选工单并打开分配面板，按 Tab 进入选项，用方向键选择负责人。按 Esc 放弃，或确认后核对选中行。',
            descriptionEn:
                'Select tickets and open the panel. Tab to the options and use the arrow keys to pick an owner. Press Escape to discard or confirm to update only the selected rows.',
        },
    ],
    tooltip: [
        {
            file: 'tooltip-pin-demo',
            title: '图标操作说明',
            titleEn: 'Explain an icon action',
            description: '悬停或聚焦图钉查看操作，按 Enter 切换置顶状态。按 Esc 关闭提示，焦点仍在按钮上。',
            descriptionEn:
                'Hover or focus the pin to see its action. Press Enter to toggle the pin, then Escape to dismiss the hint without leaving the button.',
        },
        {
            file: 'tooltip-disabled-demo',
            title: '解释禁用原因',
            titleEn: 'Explain a disabled action',
            description: '聚焦或悬停在不可用的提交按钮外层，查看缺少的步骤。勾选核对项后即可提交报销单。',
            descriptionEn:
                'Focus or hover the area around the disabled button to learn what is missing. Verify the receipt to enable submission.',
        },
        {
            file: 'tooltip-file-demo',
            title: '查看完整文件名',
            titleEn: 'Inspect a full filename',
            description: '点击省略的文件名或按 Enter 查看完整版本号。长名称在提示内换行，点击外部或按 Esc 关闭。',
            descriptionEn:
                'Click the truncated filename or press Enter to inspect the full version. The name wraps inside the hint. Click outside or press Escape to dismiss it.',
        },
    ],
} as const;
