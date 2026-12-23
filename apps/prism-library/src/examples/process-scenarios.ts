export const processScenarios = {
    steps: [
        {
            file: 'steps-tenant-demo',
            title: '租户开通与重试',
            titleEn: 'Tenant provisioning and retry',
            description: '开始开通后尝试分配 100 GB。空间不足时改选 20 GB，只重试分配步骤，不重复登记租户。',
            descriptionEn:
                'Start provisioning and request 100 GB. If space runs out, switch to 20 GB and retry allocation without registering the tenant again.',
        },
        {
            file: 'steps-trace-demo',
            title: '运单节点回看',
            titleEn: 'Shipment history',
            description: '点击节点或聚焦后按回车、空格查看记录。回看不改变运输状态，尚未签收的节点不可选。',
            descriptionEn:
                'Click a step or press Enter or Space to inspect its record without changing the shipment. Delivery is unavailable until signed for.',
        },
        {
            file: 'steps-handover-demo',
            title: '迁移交接清单',
            titleEn: 'Migration handover',
            description: '按顺序核对迁移条件。撤销前面的确认后，后续步骤也需要重新核对。',
            descriptionEn:
                'Check each migration requirement in order. Clearing an earlier check also clears all checks that depend on it.',
        },
    ],
    timeline: [
        {
            file: 'timeline-receipt-demo',
            title: '投递回执',
            titleEn: 'Delivery receipt',
            description: '回执超时不代表投递失败。先手动查询结果，确认失败后再重试，保留原始投递记录。',
            descriptionEn:
                'A missing receipt is not a failure. Check the result manually, then retry only after a confirmed failure. The first attempt stays visible.',
        },
        {
            file: 'timeline-audit-demo',
            title: '变更日志筛选',
            titleEn: 'Filter the change log',
            description: '按操作人检索并切换时间顺序。输入不存在的姓名，再清空搜索以恢复全部记录。',
            descriptionEn:
                'Search by operator and reverse the timeline. Try an unknown name, then clear the search to restore all changes.',
        },
        {
            file: 'timeline-notes-demo',
            title: '工单往来记录',
            titleEn: 'Ticket correspondence',
            description: '客服与仓库轮流补充工单备注。左右两侧区分发言方，空白内容不能提交。',
            descriptionEn:
                'Support and warehouse staff take turns adding notes on opposite sides of the timeline. Blank notes are not accepted.',
        },
    ],
    progress: [
        {
            file: 'progress-export-demo',
            title: '分批导出',
            titleEn: 'Batch export',
            description: '模拟导出五批订单，可暂停和继续。第三批首次处理失败，重试时保留已完成的两批。',
            descriptionEn:
                'Simulate exporting five order batches. Pause and resume, then retry the third batch after its first attempt fails. The first two batches are kept.',
        },
        {
            file: 'progress-quota-demo',
            title: '归档容量预估',
            titleEn: 'Archive capacity',
            description: '勾选要归档的资料。仪表盘最多显示 100%，超出配额时仍显示实际用量和缺口。',
            descriptionEn:
                'Choose data to archive. The gauge stops at 100%, but the actual usage and any shortfall remain visible.',
        },
        {
            file: 'progress-review-demo',
            title: '单据复核',
            titleEn: 'Document review',
            description: '逐单选择通过或退回，对比已复核和已通过的比例。全部复核不等于全部通过。',
            descriptionEn:
                'Approve or return each document. Compare the reviewed and approved portions: completing every review does not mean every document passed.',
        },
    ],
} as const;
