# 工作台 · 带路由的子应用

按 [快速开始](../../README.md) 启动。嵌入开发时使用 `admin` 登录；独立模式可直接打开并切换主题。

- [应用总览](http://localhost:3100/workbench/home)：从只读会话快照读取用户显示名，展示四项指标、近 7 / 14 天趋势和待办进度。优先显示逾期和今日任务，同组按优先级、日期排序。嵌入时快捷入口只列出在线且当前用户有权访问的应用。
- [日程中心](http://localhost:3100/workbench/schedule)（[独立地址](http://localhost:3101/schedule)）：选择日期查看、添加、完成或改期。方向键切换日 / 周，Page Up 和 Page Down 切月。日历包括已完成任务，快捷筛选仅统计未完成任务，「未来 7 天」从明天起算。与总览共用[任务会话](../../packages/mock/src/task-session.ts)，嵌入时和任务清单共享同一标签页的模拟任务。
- 消息调试：独立模式本地预览，嵌入模式通知主应用。
- 运行信息：对比[独立运行](http://localhost:3101/about)与[嵌入运行](http://localhost:3100/workbench/about)的路由基址。

[控件示例](http://localhost:3100/library/controls)和[图标库](http://localhost:3100/library/icons)已迁至组件库（[独立地址](http://localhost:3104/icons)）。图标搜索、预览、复制与注册见[开发指南](../docs/development.md#共享图标库)。

## 页面与操作权限

嵌入时总览和日程中心分别需要 `prism-workbench:home` 和 `prism-workbench:schedule`。日程入口随授权更新；[新增、改期](./src/pages/schedule/index.vue)分别需要 `tasks.create`、`tasks.edit`，[完成或重开](./src/components/agenda-item.vue)需要 `tasks.move`。操作处理函数会再次检查权限。

[独立开发配置](./.env.development) 通过 `VITE_STANDALONE_USER=demo` 提供模拟身份。嵌入时只使用宿主会话；生产独立运行或宿主未提供权限时不允许写入。

[入口](./src/main.ts)在每次挂载时创建[路由](./src/router/index.ts)并注入 14 天演示指标，卸载时销毁 history 监听。首页和日程通过[领域注入契约](../../packages/domain/src/vue/index.ts)消费当前挂载的数据；[日程分组](./src/pages/schedule/model.ts)只留在日程页。新增页面时使用命名路由并同步页面授权，不要硬编码宿主前缀。示例见[接入指南](../docs/development.md)。
