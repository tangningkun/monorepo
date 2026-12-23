# 数据看板 · 趋势分析与经营报表

按[快速开始](../../README.md)启动。在[主应用](http://localhost:3100/analytics/overview)中使用侧栏切换页面，或在[独立应用](http://localhost:3102/overview)中使用顶部导航。[页面目录](./src/catalog.ts)与[路由入口](./src/router/index.ts)共同定义两个可直接访问的页面。

- [趋势分析](./src/pages/overview/index.vue)（[独立打开](http://localhost:3102/overview)）：切换近 7 天或 14 天，选择访问量、访客人次、订单量或成交金额，查看与紧邻上一等长周期的环比、净变化、日均值和单日峰值。悬停、聚焦或点选图表中的日期可逐日比较。
- [经营报表](./src/pages/reports/index.vue)（[独立打开](http://localhost:3102/reports)）：默认显示最近 14 天，可选择含首尾两天的日期范围，清空日期显示全部样本。每日明细支持排序、分页和多选，可将当前页、全部筛选结果或选中行导出为 CSV。金额单位为元，下单率以百分数导出。

[启动入口](./src/main.ts)注入截至本地当天的 [28 天演示样本](../../packages/mock/src/traffic.ts)，最近 14 天与工作台共用。[本地日期处理](./src/features/traffic/model.ts)只处理传入记录，不填充模拟对比期；比较与汇总从 [@prism/domain](../../packages/domain/src/index.ts) 导入，与[仪表盘模板](../prism-library/src/pages/template-dashboard/index.vue)共用。趋势只展示具备两个完整周期的选项；记录不足时可转到报表查看已有日期，没有记录时展示空态。

访客人次是每日独立访客数之和，跨天不去重。区间下单率按总订单量除以总访问量后乘 100，客单价按总成交金额除以总订单量，两者保留两位小数精度；分母为零时返回 `null`，不显示比值。手算样本：10 次访问、2 单、100 元与 90 次访问、3 单、300 元合计下单率为 **5%**，客单价为 **80 元**，不是每日比值的平均数。

报表按本地公历日期筛选，范围含首尾，清空范围纳入全部历史。周期对比使用末尾两个相邻完整周期（各 7 或 14 天），不足时模型抛出 `RangeError`，页面不提供该周期选项。环比返回比例（`1` 表示增长 100%），上期为零时返回 `null`。见[手算回归](./tests/analytics.test.ts)和[F7-08 复用边界](../../packages/packages.md#统计口径与模板复用)。
