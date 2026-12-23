export const controlScenarios = {
    button: [
        {
            file: 'button-demo',
            title: '添加与重置',
            titleEn: 'Add and reset',
            description: '连续点击“添加一项”累加数量，再点击“重置”。合计归零后，重置按钮不可用。',
            descriptionEn: 'Add a few items, then reset the count. Reset becomes unavailable once the total is zero.',
        },
        {
            file: 'button-form-demo',
            title: '提交表单与还原草稿',
            titleEn: 'Submit and revert a form',
            description: '输入显示名称，按 Enter 或点击“保存”。再次编辑后点击“还原”，输入框会恢复上次保存的名称。',
            descriptionEn:
                'Type a display name and press Enter or Save. Edit it again, then choose Revert to restore the last saved name.',
        },
        {
            file: 'button-loading-demo',
            title: '同步时防止重复操作',
            titleEn: 'Prevent duplicate syncs',
            description: '点击“同步草稿”，在加载图标出现时再次尝试点击。模拟同步结束后，版本只增加一次。',
            descriptionEn:
                'Sync the draft and try clicking again while the spinner is visible. The simulated sync advances the revision only once.',
        },
    ],
    tag: [
        {
            file: 'tag-demo',
            title: '移除与恢复分类',
            titleEn: 'Remove and restore categories',
            description: '点击分类标签上的关闭按钮，移除不需要的分类。点击“恢复标签”将所有分类按原顺序放回。',
            descriptionEn:
                'Close any category tags you no longer need. Restore tags brings them all back in their original order.',
        },
        {
            file: 'tag-status-demo',
            title: '审核进度标记',
            titleEn: 'Track review status',
            description: '提交草稿并通过审核，观察标签的图标和文字如何随进度变化。新建草稿可重新开始。',
            descriptionEn:
                'Request a review, then approve the draft. Follow the changing icon and label, or start a new draft to repeat the workflow.',
        },
        {
            file: 'tag-keywords-demo',
            title: '录入不重复的关键词',
            titleEn: 'Build a unique keyword list',
            description: '输入关键词后按 Enter 生成标签。空白或重复的关键词无法添加；移除标签后可再次添加。',
            descriptionEn:
                'Type a keyword and press Enter to create a tag. Blank or duplicate entries are ignored. Remove a tag to add it again.',
        },
    ],
    'copy-text': [
        {
            file: 'copy-text-demo',
            title: '复制工单编号',
            titleEn: 'Copy a ticket ID',
            description: '点击按钮或按 Enter 复制编号。成功提示会在两秒后消失。浏览器禁止写入时，可直接选中编号复制。',
            descriptionEn:
                'Click the button or press Enter to copy the ID. The confirmation lasts two seconds. If the browser blocks copying, select the ID and copy it manually.',
        },
        {
            file: 'copy-text-edit-demo',
            title: '编辑交接备注',
            titleEn: 'Edit a handover note',
            description: '复制后修改备注，旧提示随即消失。空白备注无法复制。浏览器拒绝写入时，输入框自动选中全文。',
            descriptionEn:
                'Edit the note after copying to clear the previous result. Blank notes disable copying. If clipboard access fails, the input selects the full note.',
        },
        {
            file: 'copy-text-retry-demo',
            title: '重试获取分享链接',
            titleEn: 'Retry loading a share link',
            description: '首次获取链接会模拟失败。重试后才会写入剪贴板。如果写入受限，可以从只读框手动复制链接。',
            descriptionEn:
                'The first attempt simulates a failed link lookup. Retry to copy the link. If clipboard access is blocked, copy the link from the read-only field.',
        },
    ],
    input: [
        {
            file: 'input-demo',
            title: '按回车搜索项目',
            titleEn: 'Search projects on Enter',
            description: '输入项目名，按 Enter 搜索。输入法选词时不会提交，清空输入框会同时清除搜索记录。',
            descriptionEn:
                'Enter a project name and press Enter to search. Confirming an IME candidate does not submit. Clear the field to reset the last search.',
        },
        {
            file: 'input-reveal-demo',
            title: '核对遮挡的兑换码',
            titleEn: 'Reveal a masked voucher code',
            description: '点击输入框末尾的“显示”核对示例兑换码，修改后再次隐藏。切换显示方式不会清空内容。',
            descriptionEn:
                'Choose Show at the end of the field to check the sample code. Edit it and hide it again without losing your changes.',
        },
        {
            file: 'input-edit-demo',
            title: '解锁并聚焦名称',
            titleEn: 'Unlock and focus a name',
            description: '点击“编辑名称”后输入新名称。按 Enter 或点击“完成”保存，按 Esc 或点击“取消”恢复原名。',
            descriptionEn:
                'Choose Edit name and type a new name. Save with Enter or Done, or restore the original with Esc or Cancel.',
        },
        {
            file: 'input-validation-demo',
            title: '离开输入框后校验',
            titleEn: 'Validate a handle on blur',
            description: '输入 12 后移出焦点，查看格式提醒。改为 prism_web，提示会立即变为“格式正确”。',
            descriptionEn:
                'Type 12 and move focus away to trigger a hint. Replace it with prism_web to see the format accepted as you type.',
        },
    ],
    'number-input': [
        {
            file: 'number-input-demo',
            title: '以半小时为单位估算工时',
            titleEn: 'Estimate in half-hour steps',
            description: '用 ↑ 和 ↓ 在 0–24 小时内按半小时调整工时，观察下方读数。',
            descriptionEn: 'Use ↑ and ↓ to adjust the estimate in half-hour steps between 0 and 24 hours.',
        },
        {
            file: 'number-input-discount-demo',
            title: '保留上次有效的优惠',
            titleEn: 'Keep the last valid discount',
            description: '比较输入 120 和 20 后的优惠金额，再清空输入。',
            descriptionEn: 'Compare the applied discounts after entering 120 and 20, then clear the field.',
        },
        {
            file: 'number-input-total-demo',
            title: '按单价和数量计算总价',
            titleEn: 'Calculate an order total',
            description: '输入带小数的单价，再调整数量并移出焦点。单价保留两位小数，数量取整；任一项为空时不显示金额。',
            descriptionEn:
                'Enter a decimal price, change the quantity and tab away. Prices round to cents and quantities to whole units. Clear either field to hide the amount.',
        },
    ],
    select: [
        {
            file: 'select-demo',
            title: '搜索并多选分类',
            titleEn: 'Find and combine categories',
            description: '搜索“开发”并选中它，保留原有的设计分类。再点一次可取消选择；已归档分类不可选。',
            descriptionEn:
                'Search for Development and select it alongside Design. Select it again to remove it. Archived is unavailable.',
        },
        {
            file: 'select-delivery-demo',
            title: '区分零运费与未选择',
            titleEn: 'Distinguish free pickup from no choice',
            description: '切换配送方式查看运费。门店自提的费用是 0，点击清空按钮才会回到未选择状态。',
            descriptionEn:
                'Switch delivery methods to compare fees. Store pickup costs zero. Clear the field to see how that differs from making no choice.',
        },
        {
            file: 'select-members-demo',
            title: '带状态提示的人员选项',
            titleEn: 'Show reviewer availability',
            description: '打开审核人列表，比较“已分配”和“休假中”标记。选择另一位可用成员，再打开列表核对分配结果。',
            descriptionEn:
                'Open the reviewer list and compare Assigned and Away. Pick a different available member, then reopen the list to verify the assignment.',
        },
        {
            file: 'select-search-demo',
            title: '无匹配时推荐导出格式',
            titleEn: 'Suggest formats for an empty search',
            description: '输入 ZIP 查看无匹配提示。改搜 PDF，按 Enter 选中，再直接输入 CSV 重新搜索。',
            descriptionEn:
                'Try ZIP to see the empty state. Search for PDF and press Enter to select it, then type CSV to search again.',
        },
        {
            file: 'select-loading-demo',
            title: '按时段刷新空闲会议室',
            titleEn: 'Refresh rooms by time slot',
            description:
                '选一号会议室，切到下午场并打开列表。原选择会清空，查询后只显示二号和三号。查询中切到其他组件再返回，只会重查最后选定的时段。',
            descriptionEn:
                'Choose Room A, turn on Afternoon and reopen the list. The selection clears, then only Rooms B and C appear. If you switch pages mid-query, returning restarts only the latest time slot.',
        },
    ],
    'date-picker': [
        {
            file: 'date-picker-demo',
            title: '跨月选择日期区间',
            titleEn: 'Pick a range across months',
            description: '在 RangePicker 中选择不同月份的起止日期，核对区间。',
            descriptionEn: 'Choose start and end dates in different months in RangePicker and check the range.',
        },
        {
            file: 'date-picker-booking-demo',
            title: '限定两周内的预约',
            titleEn: 'Book within a two-week window',
            description: '从本地今天起的 14 天内选择预约日。重开面板或返回本页时更新范围，原日期过期会清空并提示。',
            descriptionEn:
                'Book one of the 14 days starting today. Reopening the calendar or returning to this page refreshes the window and clears an expired date with a notice.',
        },
        {
            file: 'date-picker-linked-demo',
            title: '联动出发和返程日期',
            titleEn: 'Link departure and return dates',
            description: '先选出发日期解锁返程日历。选好返程后，将出发日改到返程之后，原返程日期会自动清空。',
            descriptionEn:
                'Pick a departure to unlock the return calendar. Set a return date, then move departure past it to clear the invalid return.',
        },
        {
            file: 'date-picker-deadlines-demo',
            title: '标记每月报销截止日',
            titleEn: 'Mark recurring expense deadlines',
            description: '查看每月 5 日和 20 日下方的圆点。分别选择带标记和不带标记的日期，比较当天的报销提醒。',
            descriptionEn:
                'Look for dots under the 5th and 20th of each month. Pick a marked day and then an unmarked one to compare the expense reminders.',
        },
        {
            file: 'date-picker-week-demo',
            title: '快捷生成七天报表周期',
            titleEn: 'Build a seven-day report window',
            description:
                '在底部直接选从今天开始的 7 天，或先选一天再从该日起算。重新打开会开始新选择，取消会恢复原区间。',
            descriptionEn:
                'Use the footer shortcut for seven days starting today, or pick a different start first. Reopening starts a new selection; cancel to restore the previous range.',
        },
    ],
    'tree-select': [
        {
            file: 'tree-select-demo',
            title: '联动勾选部门和团队',
            titleEn: 'Select departments and teams together',
            description: '初始只选前端组，研发部显示半选。勾选研发部后再取消后端组，观察父节点与团队键值的变化。',
            descriptionEn:
                'Only Web is selected at first, leaving Engineering partially checked. Select Engineering and then untick Backend to compare the parent state and team IDs.',
        },
        {
            file: 'tree-select-folder-demo',
            title: '选择可写入的文件夹',
            titleEn: 'Choose a writable folder',
            description:
                '打开后会展开当前文件夹所在的分支。点击箭头折叠目录，点击名称选择保存位置；带锁的归档目录不可选。',
            descriptionEn:
                'Open the tree to see the current folder expanded into view. Use arrows to collapse branches and names to choose a destination. The locked archive is unavailable.',
        },
        {
            file: 'tree-select-topics-demo',
            title: '独立订阅周报与每日快讯',
            titleEn: 'Choose weekly and daily updates separately',
            description: '在已订阅科技快讯的基础上勾选新闻摘要。取消摘要不会取消每日快讯，订阅数只随当前选项变化。',
            descriptionEn:
                'Add the weekly News digest alongside daily Tech updates. Uncheck the digest again: the daily subscription stays selected and the count drops by one.',
        },
        {
            file: 'tree-select-lazy-demo',
            title: '展开加载与失败重试',
            titleEn: 'Retry a failed branch load',
            description: '展开资源库，首次加载失败后重新尝试。选择图片或字体，再展开查看已加载的内容。',
            descriptionEn:
                'Expand the asset library and retry after the first failure. Select Images or Fonts, then reopen the branch to see its cached content.',
        },
        {
            file: 'tree-select-scope-demo',
            title: '空收藏与频道范围切换',
            titleEn: 'Recover from an empty favorites list',
            description:
                '打开空的收藏列表查看指引。关闭“仅收藏”，展开工作室选择频道；切回收藏时会清除不在范围内的选择。',
            descriptionEn:
                'Open the empty favorites list for a hint. Turn off Favorites only, expand Studio and pick a channel. Switching back clears the out-of-scope choice.',
        },
    ],
    cascader: [
        {
            file: 'cascader-demo',
            title: '按区域选择城市',
            titleEn: 'Choose a city by region',
            description: '先在华东和华南之间切换，观察完整路径保持不变。选定城市后才会记录区域和城市两个键值。',
            descriptionEn:
                'Switch between East and South China without picking a city. The saved path stays unchanged until you choose a city and commit both keys.',
        },
        {
            file: 'cascader-multiple-demo',
            title: '跨日期选择多个班次',
            titleEn: 'Combine shifts across days',
            description:
                '保留周六上午，再选择周日上午。两个班次共用上午标识，但完整路径不同；再次点击某个班次可单独移除。',
            descriptionEn:
                'Keep Saturday morning and add Sunday morning. Both shifts use the same morning key but have different paths. Select a shift again to remove just that one.',
        },
        {
            file: 'cascader-progress-demo',
            title: '区分浏览路径与已选分类',
            titleEn: 'Compare browsing with the applied category',
            description:
                '逐级点击图书、艺术和素描，比较上次浏览与已应用路径。重新打开后改看音乐，不选钢琴就关闭，原分类仍生效。',
            descriptionEn:
                'Browse Books → Art → Drawing and compare the two paths. Reopen the picker, browse Music and dismiss it without picking Piano. Drawing stays applied.',
        },
        {
            file: 'cascader-stock-demo',
            title: '按库存选择商品规格',
            titleEn: 'Choose an in-stock variant',
            description: '打开笔记本规格，比较售罄的 A4 和有货的 A5。选择可用规格后查看由商品和规格组成的编号。',
            descriptionEn:
                'Open Notebook and compare the sold-out A4 with the available A5. Choose an available size to see the product and variant combined into an item code.',
        },
        {
            file: 'cascader-lazy-demo',
            title: '按楼栋加载并缓存房间',
            titleEn: 'Load and cache rooms by building',
            description:
                '选择 A 座后立即切换到 B 座，未完成的请求会取消。等房间显示后选择一个，再访问已加载楼栋，观察请求次数。',
            descriptionEn:
                'Choose Building A and quickly switch to B to cancel the pending request. Wait for rooms, pick one, then revisit a loaded building and check the request count.',
        },
    ],
    checkbox: [
        {
            file: 'checkbox-demo',
            title: '通知渠道全选与半选',
            titleEn: 'Select all notification channels',
            description: '只勾选邮件或短信时，全选框会显示半选。点击“全选”同时打开两个渠道，再点击一次全部关闭。',
            descriptionEn:
                'Leave just Email or SMS checked to see a mixed state. Select all to enable both channels, then click again to clear them.',
        },
        {
            file: 'checkbox-review-demo',
            title: '核对后提交订单',
            titleEn: 'Require a review before submitting',
            description: '勾选核对声明以启用提交。提交后复选框禁用，点击“新订单”可重新核对。',
            descriptionEn:
                'Check the statement to enable submission. The checkbox is disabled after submission. Choose New order to start again.',
        },
        {
            file: 'checkbox-limit-demo',
            title: '限制工作坊报名数量',
            titleEn: 'Limit workshop sign-ups',
            description: '最多选择两个工作坊。达到上限后只有未选项被禁用，取消任一项即可换选另一个。',
            descriptionEn:
                'Choose up to two workshops. Only unchecked options become unavailable at the limit. Untick one to free a place for another.',
        },
    ],
    switch: [
        {
            file: 'switch-demo',
            title: '显示或遮挡预览',
            titleEn: 'Show or mask a preview',
            description: '切换“显示预览”，观察名称在明文和圆点之间变化。开关上的眼睛图标也会随状态切换。',
            descriptionEn:
                'Toggle Show preview to switch between a visible name and dots. The eye icon on the switch changes with the preview.',
        },
        {
            file: 'switch-save-demo',
            title: '保存后再更新订阅',
            titleEn: 'Apply a subscription after saving',
            description: '切换每周摘要，等待模拟保存结束。保存期间无法再次切换，成功后开关位置和订阅结果才会更新。',
            descriptionEn:
                'Toggle Weekly digest and wait for the simulated save. Further changes are blocked while saving. The switch and status update only after it succeeds.',
        },
        {
            file: 'switch-quiet-demo',
            title: '免打扰时保留提示音偏好',
            titleEn: 'Preserve sound preferences in quiet mode',
            description: '先设置提示音，再打开免打扰。提示音开关会暂停使用；关闭免打扰后，之前的偏好会重新生效。',
            descriptionEn:
                'Set your sound preference, then enable Do not disturb. The sound switch becomes unavailable. Turn quiet mode off to restore your previous choice.',
        },
    ],
    dialog: [
        {
            file: 'dialog-demo',
            title: '保存或放弃项目名称草稿',
            titleEn: 'Save or discard a project rename',
            description: '重命名项目后按 Esc，再次打开核对原名称。只有点击“保存”才会更新，纯空格的名称无法保存。',
            descriptionEn:
                'Edit the project name and press Esc. Reopen it to check the original name. Only Save applies changes, and a name containing just spaces cannot be saved.',
        },
        {
            file: 'dialog-receipt-demo',
            title: '查看收据与关闭方式',
            titleEn: 'Inspect a receipt and its dismissal',
            description: '打开收据，分别尝试按 Esc、点击遮罩和点击“完成”关闭 Modal。',
            descriptionEn: 'Open the receipt and try closing the Modal with Escape, a mask click or Done.',
        },
        {
            file: 'dialog-guard-demo',
            title: '关闭前保护未保存的便签',
            titleEn: 'Guard an unsaved note',
            description:
                '写下便签后尝试按 Esc 或点击关闭，窗口会留下并提示内容将丢失。选择继续编辑或明确丢弃，空便签可直接关闭。',
            descriptionEn:
                'Type a note and try Esc or Close. A warning keeps the dialog open until you continue editing or explicitly discard the note. Empty notes close immediately.',
        },
        {
            file: 'dialog-steps-demo',
            title: '分步准备报表',
            titleEn: 'Prepare a report in two steps',
            description: '选择是否包含图表，进入下一步核对，或返回修改。点击遮罩不会退出；完成后查看准备好的文件名。',
            descriptionEn:
                'Choose whether to include charts, review the result and go back to make changes. Backdrop clicks do not exit. Finish to see the prepared file name.',
        },
        {
            file: 'dialog-nested-demo',
            title: '在偏好窗口中查看帮助',
            titleEn: 'Open help inside preferences',
            description: '切换离线副本并点击“了解详情”。按一次 Esc 只关闭帮助窗口，返回偏好窗口后仍可继续调整设置。',
            descriptionEn:
                'Toggle offline copies and choose How it works. Press Esc once to dismiss just the help dialog, then continue adjusting the preference underneath.',
        },
    ],
    'confirm-dialog': [
        {
            file: 'confirm-dialog-demo',
            title: '确认取消置顶',
            titleEn: 'Confirm before unpinning',
            description: '点击“取消置顶”后先取消，星标应保持不变。再次打开并确认后，点击“重新置顶”即可恢复。',
            descriptionEn:
                'Choose Unpin project and cancel to keep the star. Open it again and confirm, then choose Pin again to restore it.',
        },
        {
            file: 'confirm-dialog-clear-demo',
            title: '核对要清空的筛选条件',
            titleEn: 'Review filters before clearing',
            description: '查看要移除的三个条件，选择“保留筛选”查看取消反馈。再次打开并全部清空，随后可恢复筛选。',
            descriptionEn:
                'Review the three affected filters and choose Keep filters to see cancellation feedback. Reopen and clear all three, then restore them to try again.',
        },
        {
            file: 'confirm-dialog-match-demo',
            title: '输入项目名称确认归档',
            titleEn: 'Match the project name to archive',
            description:
                '先输入其他名称并确认，窗口会提示不匹配。改为区分大小写的 Prism 后再次归档，成功后可还原项目。',
            descriptionEn:
                'Try archiving with a different name to see an error. Enter Prism with matching capitalization and confirm again. Restore the project after archiving.',
        },
        {
            file: 'confirm-dialog-retry-demo',
            title: '异步发布失败后重试',
            titleEn: 'Retry a failed publication',
            description: '首次发布模拟连接中断。保持 Modal 打开，点击“重试”完成发布。',
            descriptionEn:
                'The first attempt simulates a connection failure. Choose Retry in the same Modal to finish publishing.',
        },
        {
            file: 'confirm-dialog-abort-demo',
            title: '中途停止复制任务',
            titleEn: 'Stop a copy in progress',
            description: '确认复制后，在三秒内点击正文中的“停止复制”中断任务。再次确认并等待完成，比较两次的副本数。',
            descriptionEn:
                'Confirm the copy, then use Stop copying in the dialog body within three seconds. Repeat and let it finish. Only the completed copy is counted.',
        },
    ],
    pagination: [
        {
            file: 'pagination-demo',
            title: '切换每页条数与显示范围',
            titleEn: 'Change the page size and visible range',
            description: '切换到末页核对最后一批记录的起止序号，再调整每页条数。列表回到第一页，显示范围会重新计算。',
            descriptionEn:
                'Navigate to the last page and check its record range. Change the page size to return to page one and recalculate the visible range.',
        },
        {
            file: 'pagination-filter-demo',
            title: '筛选后纠正越界页码',
            titleEn: 'Correct the page after filtering',
            description: '从第 4 页勾选“仅未读”，剩余消息只有一页，页码会自动回到 1。取消筛选后翻页查看实际消息编号。',
            descriptionEn:
                'On page four, select Unread only. The remaining messages fit on one page, so the pager corrects itself to page one. Clear the filter and page through the IDs.',
        },
        {
            file: 'pagination-request-demo',
            title: '将翻页转成查询参数',
            titleEn: 'Translate navigation into query parameters',
            description: '切换页码查看 offset 的变化，再修改每页条数查看 limit。模拟请求期间分页控件会暂时锁定。',
            descriptionEn:
                'Move between pages to change offset, then resize the page to change limit. The pager locks briefly while each simulated request runs.',
        },
    ],
    loading: [
        {
            file: 'loading-demo',
            title: '加载遮罩与交互阻止',
            titleEn: 'Block interaction under an overlay',
            description: '切换加载状态，观察 Spin 指示器，并尝试勾选“已审核”。',
            descriptionEn: 'Toggle loading, watch the Spin indicator and try changing Reviewed.',
        },
        {
            file: 'loading-delay-demo',
            title: '避免短请求闪烁',
            titleEn: 'Avoid flashes for fast queries',
            description:
                '分别运行快速和慢速查询。提示延迟 300 毫秒出现，100 毫秒的查询直接完成，只有慢查询会显示加载提示。',
            descriptionEn:
                'Run both queries. The indicator waits 300 ms, so the 100 ms query finishes without a flash and only the slow query shows a loading message.',
        },
        {
            file: 'loading-progress-demo',
            title: '可暂停的导入进度',
            titleEn: 'Pause and resume an import',
            description: '开始模拟导入，在百分比增长时暂停，再从原进度继续。达到 100% 后可重新开始。',
            descriptionEn:
                'Start the simulated import, pause while the percentage rises and resume from the same point. Start again once it reaches 100%.',
        },
    ],
    empty: [
        {
            file: 'empty-demo',
            title: '从空的置顶列表返回全部项目',
            titleEn: 'Return from an empty pinned list',
            description: '没有置顶项目时点击“查看全部项目”恢复列表。再次点击“只看置顶”，回到紧凑的空状态。',
            descriptionEn:
                'With no pinned projects, choose View all projects to restore the list. Select Pinned only to return to the compact empty state.',
        },
        {
            file: 'empty-create-demo',
            title: '在空状态中创建首个清单',
            titleEn: 'Create a first list from the empty state',
            description: '在提示下方输入清单名称并按 Enter 或点击“创建”。新清单会替换引导内容，移除它可再次查看引导。',
            descriptionEn:
                'Enter a list name beneath the prompt and press Enter or Create. The new list replaces the prompt. Remove it to see the first-use guidance again.',
        },
        {
            file: 'empty-search-demo',
            title: '搜索无结果时推荐关键词',
            titleEn: 'Offer an alternative search term',
            description: '输入不存在的工具名，空状态会复述搜索词。点击“试试 V”缩短查询，或清空输入查看所有工具。',
            descriptionEn:
                'Search for a missing tool to see the query echoed in the empty state. Try “V” for a shorter search, or clear the field to see every tool.',
        },
    ],
} as const;
