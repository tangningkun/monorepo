export const queryScenarios = {
    'remote-select': [
        {
            file: 'remote-select-demo',
            title: '本地与远程搜索',
            titleEn: 'Local vs remote',
            description: '中文界面输入 High：左侧只匹配显示标签，右侧按双语和编号检索。连续输入时取消旧查询。',
            descriptionEn:
                'Type 优先 in English. Only the remote field matches both languages and IDs. Typing cancels previous reads.',
        },
        {
            file: 'remote-select-page-demo',
            title: '追加与失败恢复',
            titleEn: 'Append and recover',
            description: '选择仓库，开启下一页失败，再加载更多。重试从失败页继续，已选仓库不变。',
            descriptionEn:
                'Pick a warehouse, fail the next page, then load more. Retry that page without losing the selection.',
        },
        {
            file: 'remote-select-label-demo',
            title: '独立回填标签',
            titleEn: 'Resolve a saved ID',
            description: '初始编号 9 不在首页。搜索其他小组并翻页，不把已选项插入结果。切换语言检查回显。',
            descriptionEn:
                'ID 9 is not on page one. Search or load more without adding the selection to results. Switch language to check its label.',
        },
        {
            file: 'remote-select-multiple-demo',
            title: '多选与异构键',
            titleEn: 'Multiple typed keys',
            description: '数字 0 和字符串 “0” 分属两人。初次姓名回填失败，重试后可继续选择、移除和清空。',
            descriptionEn:
                'Number 0 and string “0” identify different people. Retry the failed label lookup, then add, remove or clear reviewers.',
        },
        {
            file: 'remote-select-source-demo',
            title: '切换选项来源',
            titleEn: 'Replace the source',
            description: '连续切换园区。页面主动清空原选择，较慢的东区响应不能覆盖西区结果。',
            descriptionEn:
                'Switch campuses quickly. The page clears the previous choice and late East results cannot overwrite West.',
        },
    ],
    'paged-query': [
        {
            file: 'paged-query-demo',
            title: '提交与重置查询',
            titleEn: 'Apply and reset filters',
            description: '先翻页再输入 SIN。提交前只改草稿，提交或重置都回首页，保留排序和页大小。',
            descriptionEn:
                'Change pages, then enter SIN. The draft is applied only on submit. Apply or reset returns to page one without losing sort or size.',
        },
        {
            file: 'paged-query-offset-demo',
            title: '未知总数分页',
            titleEn: 'Paging without totals',
            description: '开启失败后翻页，原记录仍可查看。重试读取失败的目标页；只按 hasMore 显示下一页状态。',
            descriptionEn:
                'Fail a read and change pages. The previous rows stay visible. Retry the target page; hasMore alone controls Next.',
        },
        {
            file: 'paged-query-last-demo',
            title: '空末页回退',
            titleEn: 'Recover an empty last page',
            description: '删除模拟数据的最后一行，再次读取时空末页向前补查一次。可以恢复样本反复尝试。',
            descriptionEn:
                'Remove the last sample row. An empty final page triggers one read of the preceding page. Restore the row to repeat.',
        },
        {
            file: 'paged-query-issues-demo',
            title: '字段错误定位',
            titleEn: 'Locate field errors',
            description: '填写邮箱后模拟多条字段错误，跳过无可聚焦控件的参考编号。未知字段回退到摘要，保留输入。',
            descriptionEn:
                'Enter an email and report multiple issues. Focus skips the static reference; an unknown field focuses the summary and keeps the draft.',
        },
        {
            file: 'paged-query-selection-demo',
            title: '跨页受控选择',
            titleEn: 'Controlled selection across pages',
            description: '在不同页勾选编号。表头只操作当前页，工具栏可清除所有已选键。切换数据源时回首页并清除旧选择。',
            descriptionEn:
                'Select IDs across pages. The header affects one page only; the toolbar clears all selections. Switching sources clears selections and returns to page one.',
        },
    ],
};
