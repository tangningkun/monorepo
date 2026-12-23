export const treeScenarios = {
    tree: [
        {
            file: 'tree-keys-demo',
            title: '同名节点与稳定路径键',
            titleEn: 'Stable keys for identical titles',
            description:
                '选择东展厅的参观指南，再调换展厅顺序。数字 0 和字符串 “0” 对应不同展厅，选中和展开状态不随排序改变。',
            descriptionEn:
                'Select the East hall guide and reverse the halls. The number 0 and the string “0” identify different halls. Selection and expansion stay with the same nodes.',
        },
        {
            file: 'tree-check-demo',
            title: '联动勾选与半选',
            titleEn: 'Linked checks and partial selection',
            description:
                '应用组已勾选，研发中心显示半选。点击研发中心全选可用团队，取消数据组或重置即可恢复半选。停用的归档组不参与联动。',
            descriptionEn:
                'Apps starts checked and Engineering is partially checked. Click Engineering to include all active teams. Uncheck Data or reset to restore the partial state. Archive stays disabled.',
        },
        {
            file: 'tree-independent-demo',
            title: '确认后独立固定入口',
            titleEn: 'Confirm shortcuts independently',
            description: '点击项目概览，先放弃再重新选择并确认。树只显示已确认的快捷入口，固定或移除父项不会改变子项。',
            descriptionEn:
                'Click Project overview, discard the change, then try again and confirm. Only confirmed shortcuts appear checked. Pinning or unpinning the parent leaves its children unchanged.',
        },
        {
            file: 'tree-search-demo',
            title: '双语检索与路径保留',
            titleEn: 'Search in either language',
            description:
                '先折叠一个仓库，再搜索 Packing 查看两个包装区。输入不存在的名称后清空搜索，恢复原展开状态并保留已选路径。',
            descriptionEn:
                'Collapse a depot, then search for Packing or 包装 to see both zones. Search for a missing name, then clear the search to restore the previous expansion without losing your selection.',
        },
        {
            file: 'tree-lazy-demo',
            title: '取消加载与失败重试',
            titleEn: 'Cancel, retry and reuse a branch',
            description:
                '展开巡展相册并在加载中取消。再次展开后首次完成的模拟请求会失败，点击重试。成功后收起再展开，请求次数不再增加。',
            descriptionEn:
                'Expand Tour album and cancel while it loads. Expand again: the first completed mock request fails. Retry, then collapse and reopen the album without another request.',
        },
    ],
};
