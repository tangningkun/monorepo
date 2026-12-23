## 共享包能力清单

按[模块边界](../apps/docs/architecture.md#模块边界)从公开入口调用。下表列出实际使用方和回归入口；后续只在有消费场景时扩展契约，不复制业务页逻辑。

| 共享包与公开入口 | 实际使用方 | 已有回归 | 缺口与任务 |
| --- | --- | --- | --- |
| [@prism/utils](./utils/src/index.ts)：搜索、选项、公历、格式化；下载、DOM、颜色、Node 路径有独立子入口 | [任务搜索](../apps/prism-tasks/src/features/tasks/model.ts)、[预约范围](../apps/prism-library/src/examples/demos/date-picker-booking-demo.vue) | [选项](./utils/tests/options.test.ts)、[公历](./utils/tests/calendar.test.ts)、[通用工具](./utils/tests/utils.test.ts) | [F6-01](../apps/docs/frontend-tasks.md#f6-01-公共能力清单与-utils)：核对双语、零键和日期行为；保留现有入口 |
| [@prism/ui](./ui/src/index.ts)：`PrismForm`、`PrismDataGrid`、`applyGridFilters`、`usePagedQuery`、`useRemoteOptions`、`useTreeState`、`useTreeSearch` | [表格查询表单](../apps/prism-library/src/examples/demos/paged-query-demo.vue)、[跨页选择](../apps/prism-library/src/examples/demos/paged-query-selection-demo.vue)、[宿主用户目录](../apps/prism-host/src/pages/users/index.vue)、[左树右表](../apps/prism-library/src/pages/template-tree-grid/index.vue) | [表格查询](./ui/tests/grid-query.test.ts)、[未知总数](./ui/tests/remote-options.test.ts)、[树路径、搜索与加载](./ui/tests/hierarchy.test.ts)、[浏览器查询](../tests/e2e/query.spec.ts) | [F6-02](../apps/docs/frontend-tasks.md#f6-02-ui-查询分页和树筛选)的查询契约保持不变，[F7-03](../apps/docs/frontend-tasks.md#f7-03-左树右表--template-tree-grid)共享树搜索投影和展开恢复 |
| [@prism/request](./request/src/index.ts)：`createClient`、`isRequestFailure` | [宿主 HTTP 会话配置](../apps/prism-host/src/session/configuration.ts)把请求客户端交给会话 API | [同键读取、取消、正文超时及写入不重发](./request/tests/request.test.ts) | [F6-03](../apps/docs/frontend-tasks.md#f6-03-request-与-auth-的会话切换)已验证传输及正文共用截止时间，区分超时、主动取消和业务错误 |
| [@prism/auth](./auth/src/index.ts)：`createSession`、`installPermissions`、`usePermission` | [宿主会话初始化](../apps/prism-host/src/session/index.ts)及[用户目录权限](../apps/prism-host/src/pages/users/index.vue) | [会话恢复、身份变化、权限释放及与请求层串联](./auth/tests/session.test.ts) | [F6-03](../apps/docs/frontend-tasks.md#f6-03-request-与-auth-的会话切换)已明确[请求、会话和调用方的取消责任](../apps/docs/parallel-b-request-auth.md#请求与会话的取消责任)；不增加真实接口 |
| [@prism/micro](./micro/src/index.ts)：`createMicroApp`、`useMicro`；[路由子入口](./micro/src/router.ts)提供 `createPageRouter` | [工作台启动](../apps/prism-workbench/src/main.ts)、[工作台路由](../apps/prism-workbench/src/router/index.ts)及[组件库页面出口](../apps/prism-library/src/app.vue) | [子目录路由](../apps/prism-workbench/tests/router.test.ts)、[宿主历史和重复释放](../apps/prism-host/tests/discovery.test.ts)、[标签缓存](../tests/e2e/workspace.spec.ts) | [F6-04](../apps/docs/frontend-tasks.md#f6-04-micro-路由缓存与释放)已验证[同页导航、页面隔离和重复释放](../apps/docs/routing-design.md#标签与页面缓存) |
| [@prism/domain](./domain/src/index.ts)：纯任务和流量规则；[Vue 子入口](./domain/src/vue/index.ts)提供挂载级注入 | [任务筛选](../apps/prism-tasks/src/features/tasks/model.ts)、[分析报表](../apps/prism-analytics/src/pages/reports/index.vue)、[仪表盘模板](../apps/prism-library/src/pages/template-dashboard/index.vue) | [手算统计、零基线与完整周期](../apps/prism-analytics/tests/analytics.test.ts) | [F7-08](../apps/docs/frontend-tasks.md#f7-08-仪表盘--template-dashboard)共享[统计口径](#统计口径与模板复用)，不包含日期补齐或图表 |

- **筛选条件**：`filterOptions` 保留数字 `0` 与字符串 `'0'` 的类型及选项禁用状态。表格 `eq` 区分 `false`、`0` 和 `''`；`isNull` 只匹配 `null` 或缺失值。省略 `filter` 表示不应用列条件。见[本地查询规则](../apps/docs/data-grid.md#本地流水线)。
- **演示等待**：[远程运单](../apps/prism-library/src/examples/demos/data-grid-remote-demo.vue)和[联动城市](./mock/src/controls.ts)使用 `@prism/mock` 的 `mockDelay(ms, signal)`。已取消时立即拒绝；在途取消清除计时器并传回原取消原因，正常完成或取消后均不保留监听，见[清理测试](./mock/tests/controls.test.ts)。仅用于演示，不放入生产请求层。

## 共享领域 @prism/domain

[纯领域入口](./domain/src/index.ts)不加载 Vue、Mock 或浏览器存储。任务列表、看板和工作台日程共享[阶段、截止和紧急度规则](./domain/src/tasks.ts)，工作台与分析共享[指标及变化率](./domain/src/traffic.ts)。例如：

```typescript
import { byUrgency, dueStatus, type Task } from '@prism/domain';

/** 返回今日仍需处理的任务，按优先级排序且不重排原数组。 */
function tasksDueToday(tasks: readonly Task[], today: string) {
    return tasks.filter((task) => dueStatus(task, today) === 'today').sort(byUrgency(today));
}
```

[Vue 子入口](./domain/src/vue/index.ts)单独导出 `taskSessionKey`、`trafficKey`、`useTaskSession()` 和 `useTraffic()`。由应用入口或根组件显式提供来源，各挂载实例互不共享 Vue 状态。缺失来源报错；空样本不补假数据。参考[工作台装配](../apps/prism-workbench/src/main.ts)、[任务写命令](../apps/prism-tasks/src/features/tasks/commands.ts)和[看板历史](../apps/prism-analytics/src/stores/analytics.ts)。

现有[模拟包](./mock/src/index.ts)负责演示快照、存储和示例选项；业务代码不要从其兼容导出获取类型和规则。上述会话是前端同步契约，不是远程 DTO。接入异步 API 时需另行处理取消、错误、并发和权限。

### 统计口径与模板复用

[流量领域模型](./domain/src/traffic.ts)共享 `TrafficCounts`、`relativeChange`、`dailyReport` 和 `comparePeriods`。成交金额以元计；下单率与客单价用合计数计算，不对日比率取平均。`comparePeriods(history, days)` 取末尾两个完整相邻周期，不足时抛 `RangeError`；环比为比例，零基线返回 `null`。[分析页](../apps/prism-analytics/src/pages/overview/index.vue)和[仪表盘模板](../apps/prism-library/src/pages/template-dashboard/index.vue)复用这些计算和[手算回归](../apps/prism-analytics/tests/analytics.test.ts)，不跨应用导入。日期补齐、可用周期选择、翻译、展示格式与图表配置仍归应用；领域入口不依赖应用、UI 或其他 `@prism/*` 包。

## 共享交互 @prism/ui

[公开入口](./ui/src/index.ts)只提供项目能力，不转发 Ant 基础控件。`useTreeState` 为[受控树](../apps/docs/forms-and-controls.md#受控树与懒加载)提供路径键、半选计算、分支加载与取消。`useRemoteOptions` 管理[远程选项](../apps/docs/forms-and-controls.md#外部字段错误与远程选项)的搜索、追加与回显，`usePagedQuery` 让[用户目录](../apps/prism-host/src/pages/users/index.vue)按 `hasMore` 翻页。`matchFieldPath` 匹配外部校验路径，`applyGridFilters` 提交或重置[表单查询](../apps/docs/data-grid.md#查询表单与未知总数)。业务值、权限和 API 由应用传入；组合函数在 Vue 作用域内调用。

## 公共工具 @prism/utils

应用或共享包先声明 `"@prism/utils": "workspace:*"`，再从[公共入口](./utils/src/index.ts)按需导入。工具不依赖业务模型或 Vue 组件。

| 场景 | 用法 |
| --- | --- |
| 搜索 | `normalizeSearch` 去首尾空格并转小写；`createSearchMatcher(query)` 可复用匹配条件；`filterOptions(options, query)` 匹配 `label`、`labelEn`、`value`，保留原始键和禁用项 |
| 下载 | 从 `@prism/utils/download` 导入 `downloadBlob(blob, filename)`、`downloadText(text, filename, mime)`，仅在浏览器调用，点击后延迟释放 URL，失败由调用方处理 |
| 日期 | `formatToDate`、`formatToDateTime` 使用 Day.js 本地时间，缺省为当前时间；第二个参数可传格式 |
| 公历 | `localDay(new Date())` 取本地日期；`isCalendarDay` 校验 `YYYY-MM-DD`；`moveDay(day, 1, 'month')` 按月移动并截到月末；`monthWeeks` 返回周一开头的六周月历。参见[工作台日程](../apps/prism-workbench/src/pages/schedule/index.vue) |
| 数字与金额 | `formatNumber(value, locale, options)`、`formatCurrency(value, currency, locale, options)` 默认中文、人民币，空值及非有限数显示 `—`；金额单位为元而非分 |
| 数组和树 | `uniq`、`uniqBy` 保留首次出现项；`groupBy(items, keyOf)` 返回 Map；`buildTree(items, idOf, parentOf)` 返回 `{ data, children }` 节点，孤立项为根，重复键或循环时报错；`flattenTree` 按前序返回原数据 |
| 防抖和节流 | 复用 lodash-es 的 `debounce`、`throttle`；组件停用或销毁时调用 `cancel()`，需要立即执行待处理调用时用 `flush()` |

颜色和 DOM 辅助函数分别从 `@prism/utils/color`、`@prism/utils/dom` 导入。文件路径函数从 `@prism/utils/node` 导入，仅用于 Node.js，不进入浏览器入口。

### 实际调用与职责

- [任务筛选](../apps/prism-tasks/src/features/tasks/model.ts)和[表格查询](./ui/src/grid/core/query.ts)复用关键词匹配，应用自己决定搜索哪些字段。表格无搜索列时，空查询仍能显示全部符合列条件的行。
- [树选择器](../apps/prism-library/src/examples/demos/tree-select-demo.vue)通过选择器指定主键和父键，在视图中把结果映射为 Ant 节点；工具不接收翻译函数或组件实例。
- [表格导出](./ui/src/grid/view/grid-body.vue)与[图标下载](../apps/prism-library/src/pages/icons/index.vue)负责内容、文件名、MIME 和错误提示，工具负责创建及释放临时 URL。
- [搜索防抖](./ui/src/grid/view/query-controls.ts)和[滚动节流](./ui/src/grid/view/viewport.ts)由使用它们的 Vue 组合函数管理生命周期，避免停用页面的延迟回调继续更新状态。