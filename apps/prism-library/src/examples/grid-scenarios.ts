export const gridScenarios = [
    {
        file: 'data-grid-demo',
        title: '销售订单',
        titleEn: 'Sales orders',
        description: '订单按日期、金额降序排列。筛选客户后对比本页与全部匹配订单的金额，勾选订单导出 CSV。',
        descriptionEn:
            'Orders are sorted by date, then amount. Filter by customer, compare page and filtered totals, then export selected orders as CSV.',
    },
    {
        file: 'data-grid-group-demo',
        title: '团队工时与任务详情',
        titleEn: 'Team hours and task details',
        description: '用声明式列按团队汇总工时。切换分组字段，展开任务查看交付物。',
        descriptionEn:
            'Declarative columns group hours by team. Change the grouping field or expand a task to see its deliverable.',
    },
    {
        file: 'data-grid-edit-demo',
        title: '库存编辑与校验',
        titleEn: 'Inventory editing and validation',
        description: '批量增删或修改库存，保存后核对下方结果。切换模式前可继续编辑或确认放弃草稿。',
        descriptionEn:
            'Add, edit or delete items in a batch. Save to update the inventory below. Before switching modes, keep editing or confirm discarding the draft.',
    },
    {
        file: 'data-grid-remote-demo',
        title: '远程运单查询',
        titleEn: 'Remote shipment queries',
        description: '快速搜索会取消旧请求。开启“下次请求失败”后翻页，再点击重试。',
        descriptionEn:
            'Quick searches cancel pending requests. Enable “Fail next request”, change the page, then retry.',
    },
    {
        file: 'data-grid-virtual-demo',
        title: '五万台设备的虚拟滚动',
        titleEn: 'Virtual scrolling for 50,000 devices',
        description: '按功耗排序后输入设备 ID 定位。滚动时仅渲染视口及缓冲区内的行，并保留已选设备。',
        descriptionEn:
            'Sort by power, then jump to a device ID. Only visible rows and a small buffer render as you scroll. Selections persist.',
    },
] as const;
