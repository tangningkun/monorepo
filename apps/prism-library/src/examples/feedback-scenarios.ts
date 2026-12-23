export const feedbackScenarios = {
    descriptions: [
        {
            file: 'descriptions-demo',
            title: '账号与空值',
            titleEn: 'Account details and missing values',
            description:
                '切换账号。空邮箱显示“未填写”，角色数 0 和不允许登录的状态仍会显示。窄屏下每行只展示一个字段。',
            descriptionEn:
                'Switch accounts. Missing email addresses show “Not set”, while zero roles and a “No” sign-in flag stay visible. Narrow screens show one field per row.',
        },
        {
            file: 'descriptions-role-demo',
            title: '角色授权范围',
            titleEn: 'Role scope',
            description: '展开审计员的数据范围，查看完整的资源标识。长标识会换行，不截断内容。',
            descriptionEn:
                'Expand the auditor’s scope to read the full resource IDs. Long IDs wrap without truncation.',
        },
        {
            file: 'descriptions-review-demo',
            title: '调岗复核',
            titleEn: 'Review a transfer',
            description: '对比调岗前后的部门和角色。勾选“只看变更”可排除没有变化的字段。',
            descriptionEn:
                'Compare departments and roles before and after a transfer. Select “Changes only” to hide unchanged fields.',
        },
    ],
    alert: [
        {
            file: 'alert-demo',
            title: '维护公告',
            titleEn: 'Maintenance notice',
            description: '关闭不紧急的横幅后，焦点移到重新显示公告的按钮上。',
            descriptionEn: 'Dismiss the non-urgent banner. Focus moves to the button that brings it back.',
        },
        {
            file: 'alert-retry-demo',
            title: '备注保存失败',
            titleEn: 'Failed note save',
            description: '首次保存模拟超时。提示会保留到保存成功，修改备注后重试会提交最新内容。',
            descriptionEn:
                'The first save simulates a timeout. The error stays until a successful save. Edit the note and retry to save the latest text.',
        },
        {
            file: 'alert-unavailable-demo',
            title: '登录记录未接入',
            titleEn: 'Sign-in history unavailable',
            description: '查看无法导出的原因，返回账号概览后可重新打开登录记录。未接入不等于没有记录。',
            descriptionEn:
                'Check why export is disabled, return to the account and reopen sign-in history. An unavailable service is not an empty result.',
        },
    ],
    skeleton: [
        {
            file: 'skeleton-demo',
            title: '联系人预览',
            titleEn: 'Contact preview',
            description: '快速切换联系人，只显示最后所选的资料。系统偏好减少动画时，头像和正文占位保持静止。',
            descriptionEn:
                'Switch contacts quickly. Only the last selection loads. The avatar and text placeholders stay still when reduced motion is enabled.',
        },
        {
            file: 'skeleton-search-demo',
            title: '查找成员',
            titleEn: 'Find members',
            description: '搜索账号，读取时用静态骨架占位。试试输入 guest，查询结束后可清除筛选查看全部成员。',
            descriptionEn:
                'Search by account name. A static skeleton appears while searching. Try guest, then clear the filter to see all members.',
        },
        {
            file: 'skeleton-refresh-demo',
            title: '刷新待审数量',
            titleEn: 'Refresh pending requests',
            description: '首次读取显示骨架。模拟刷新失败后重试，观察旧数量在刷新和失败时都保留，直到新结果返回。',
            descriptionEn:
                'Read the initial count, then simulate a failed refresh and retry. Only the first read uses a skeleton. The last count stays visible until the next successful response.',
        },
    ],
} as const;
