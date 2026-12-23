# 任务清单 · 可选宿主通信

按 [快速开始](../../README.md) 启动。对比 [独立运行](http://localhost:3103/) 与 [嵌入运行](http://localhost:3100/tasks/list)。嵌入时新增任务会发送主应用通知。

- [任务列表](http://localhost:3103/list)：回车快速添加，点击标题编辑。支持优先级、截止日期、中英文搜索和状态筛选。批量完成、删除只作用于当前结果中的选中项，删除前需确认。
- [任务看板](http://localhost:3103/board)：在待处理、进行中、已完成三栏间拖动，或用状态下拉框移动任务。列表和看板保留各自的筛选条件，通过[任务组合函数](./src/composables/use-task-commands.ts)使用本次挂载的[任务会话](../../packages/domain/src/vue/index.ts)，阶段与截止规则由[共享领域包](../../packages/domain/src/tasks.ts)提供。

## 页面与操作权限

嵌入时由宿主分别授权 `prism-tasks:list` 和 `prism-tasks:board`。开发登录页点击「一键填入」，用 `admin` 验证读写，退出后把用户名改为 `reader` 验证只读列表和看板拒绝访问。

[任务命令](./src/features/tasks/commands.ts) 在提交时重新检查[操作权限](../../packages/auth/src/permissions.ts)，不只依赖按钮是否可见：

- `tasks.create`：快速或详细新增；`tasks.edit`：修改任务资料。
- `tasks.delete`：单项或批量删除。
- `tasks.move`：勾选、重开、拖动、切换状态或批量完成。新建非待处理任务或编辑时改变状态，也需要此权限。

独立开发通过 [`.env.development`](./.env.development) 显式设置 `VITE_STANDALONE_USER=demo`。嵌入时只使用宿主提供的只读快照；生产独立运行或宿主未提供权限时不允许写入。真实业务接口仍需服务端鉴权。

[任务清单](./src/app.vue) 与工作台使用同一套[模拟任务读写接口](../../packages/mock/src/tasks.ts)。嵌入时在主应用当前标签页的 `sessionStorage` 中共享，切换模块和刷新均保留，退出登录后重置。独立端口使用自己的会话和主题偏好，不与主应用同步。通信契约和清理规则见[架构说明](../docs/architecture.md)。
