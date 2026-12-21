# Prism Web · Vue 微前端工作区

**Prism Web**（`prism-web`）是与后端 `Prism-Arch` 配套的前端工作区，使用 **Vite + Vue 3 + TypeScript + Qiankun + Pinia** 和 pnpm。`pnpm dev` 启动演示环境，`pnpm dev:arch` 接入真实登录、权限和用户管理。配置和联调步骤见 [Prism-Arch 接入指南](./apps/docs/prism-arch-integration.md)。

后续采用“**业务只接真实 API，静态数据仅用于组件示例和单元测试**”的[联合开发方案](./apps/docs/development-plan.md#联合开发边界)。当前任务、日程、分析、工作台指标及 Host 通知仍有演示数据，`dev:arch` 不会自动替换它们；当前产物尚不是全业务真实接入版本。

**宿主决定信任哪些来源，子应用发布有哪些页面，当前用户的权限决定能访问哪些页面。** [宿主来源表](./apps/prism-host/src/modules/manifest.ts) 配置名称、入口、路由前缀、启停、固定和顺序。子应用通过 [Vite 工厂](./settings/vite/src/index.ts) 在开发服务和 `dist` 提供 `prism.manifest.json`（`version: 1`）。宿主立即并行探测，此后每 5 秒更新在线目录，按用户权限同步路由、菜单、搜索、标签和工作台快捷入口。离线时保留当前深链；只有已登录且有权访问该在线页面时才加载子应用。

## 开发启动

准备 Node.js **≥ 20.18.1** 和 pnpm **9.15.9**，在仓库根目录执行：

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

打开[开发登录页](http://localhost:3100/login)，点击「一键填入」。直接登录为 `admin`（全部演示页面和任务操作），也可只改用户名为 `reader`（仅查看任务列表）或 `guest`（只进入 Host 首页）。切换账号前先退出。登录后保留合法深链的查询串和锚点，无权访问时显示提示，不挂载原页面。

独立地址不经过宿主登录。任务清单和工作台仅在独立开发时显式启用模拟身份，生产环境缺少权限来源时不允许写入。详见[任务 B 验收记录](./apps/docs/parallel-b-request-auth.md#前端验收记录)。

- **工作台**：查看今日指标、近 7 / 14 天趋势和优先待办；在[日程中心](http://localhost:3100/workbench/schedule)按日期添加、改期和完成任务。
- **数据看板**：[趋势分析](http://localhost:3100/analytics/overview)展示访问量、访客、订单和成交额；在[经营报表](http://localhost:3100/analytics/reports)按日期查看明细、导出 CSV。
- **任务清单**：[任务列表](http://localhost:3100/tasks/list)支持编辑、组合筛选与批量操作；在[任务看板](http://localhost:3100/tasks/board)拖动卡片或切换状态。工作台和任务清单在宿主同一标签页共享模拟任务。退出登录会清除会话，保留主题和语言偏好。
- **主题与语言**：登录页、主应用和独立子应用支持中英文、浅色 / 深色与五种主题色。嵌入应用继承主应用的[共享样式](./packages/ui/style.scss)，切换主题不会重挂载页面。
- **[组件库](http://localhost:3100/library/controls)**包含综合示例、[图标库](http://localhost:3100/library/icons)和 21 个组件详情页。组件详情提供交互示例、双语 API 和可复制的 Vue 源码。178 个离线图标支持语义分类、中英关键词和来源筛选，可复制 Vue / SVG、下载 SVG，并使用[可信本地 SVG 组件](./apps/docs/development.md#共享图标库)。
- **[选择器](http://localhost:3104/select)**：单选和多选默认可按中英文标签、业务键搜索。传 `:searchable="false"` 关闭搜索。
- **数据表格**：[独立示例](http://localhost:3104/data-grid) · [宿主示例](http://localhost:3100/library/data-grid)。涵盖订单查询与 CSV、分组和详情、库存编辑、模拟远程分页及 5 万行虚拟滚动。
- **表单**：[独立示例](http://localhost:3104/form) · [宿主示例](http://localhost:3100/library/form)。涵盖配置与插槽、条件联动、异步校验、失败重试和表格增改；配套提供 Drawer、Message、RadioGroup 和 Textarea。

| 应用 | 独立地址 | 主应用中的默认路由 | `order` |
| --- | --- | --- | --- |
| [主应用（prism-host）](./apps/prism-host/) | <http://localhost:3100/> | `/`（首页、应用目录和最近访问） | — |
| [工作台](./apps/prism-workbench/) | <http://localhost:3101/> | `/workbench/home` | 10 |
| [数据看板](./apps/prism-analytics/) | <http://localhost:3102/> | `/analytics/overview`（初始固定） | 20 |
| [任务清单](./apps/prism-tasks/) | <http://localhost:3103/> | `/tasks/list` | 30 |
| [组件库](./apps/prism-library/) | <http://localhost:3104/> | `/library/controls` | 40 |
| [Host 内置用户管理](./apps/prism-host/src/pages/users.vue) | 与主应用共用 3100 | `/system/users`（Prism-Arch 模式） | — |

用户管理是平台内置页面，由 Host 直接加载，不再启动系统管理子应用或依赖 3105。登录、会话和用户管理共用 Host；四个业务子应用仍通过 Qiankun 接入。

根目录的 `pnpm dev` 会检查各应用的开发端口，重建共享 Vite 配置，再并行启动 `apps/prism-*`。如果端口重复或已被占用，启动会中止。请检查提示中应用的 `VITE_PORT`，或在运行旧服务的终端按 `Ctrl+C` 停止后重试。

升级旧版本后请重启开发服务。只刷新浏览器不能让旧服务提供[注册 JSON](http://localhost:3104/prism.manifest.json)。

## 开发文档

- [架构与运行机制](./apps/docs/architecture.md)：模块边界、注册校验、路由、生命周期和通信。
- [统一页面路由](./apps/docs/routing-design.md)：增量注册、导航桥、浏览器历史、标签与页面缓存。
- [Pinia 状态管理](./apps/docs/development.md#pinia-状态管理)：各应用实例隔离、Setup Store、字段持久化和会话重置。
- [请求、会话与权限](./apps/docs/development.md#请求会话与权限) · [任务 B 验收记录](./apps/docs/parallel-b-request-auth.md#前端验收记录)：开发身份、操作权限、故障模拟和待联调协议。
- [子应用接入指南](./apps/docs/development.md)：以第 5 个子应用报表中心（3105）演示注册、分组、加页、独立运行、嵌入和停用。
- [组件开发指南](./apps/docs/component-architecture.md) · [19 组基础控件与表单](./apps/docs/forms-and-controls.md) · [任务 A 验收记录](./apps/docs/parallel-a-forms.md#前端验收记录)：使用 `@prism/ui`，增加控件、双语示例和 API。
- [联合开发与分期验收](./apps/docs/development-plan.md#下一阶段先交付什么)：Prism-Arch 契约、前后端工作包、组件与图标增量及真实环境完成条件。
- [共享样式与主题](./apps/docs/development.md#共享样式与主题) · [图标注册](./apps/docs/development.md#共享图标库) · [演示数据现状](./apps/docs/development.md#使用模拟数据)：新业务复用 [@prism/ui](./packages/ui/) 并通过 [@prism/api](./packages/api/) 接真实接口；Mock 仅保留在组件示例和单元测试中。
- [命名与旧链接迁移](./apps/docs/architecture.md#应用改名与旧链接) · [TypeScript 配置](./apps/docs/development.md#typescript-与组件命名)：目录、注册名、路径别名与 `sys-ui-*` 约定。
- [部署与排障](./apps/docs/deployment.md)：环境变量、静态托管、跨域、独立发布、回滚及验收清单。

[DataGrid 接入指南](./apps/docs/data-grid.md)和[表单字段与校验契约](./apps/docs/forms-and-controls.md#字段与校验契约)分别说明表格与表单的接入方式。真实会话、任务数据接入和浏览器回归的优先级及验收条件见[前端开发计划](./apps/docs/development-plan.md#下一阶段先交付什么)。

## 测试、构建与预览

```powershell
pnpm test
pnpm build
pnpm preview
```

`dev` 与 `build` 会先构建共享 Vite 配置。`build` 对宿主和四个子应用执行 `vue-tsc --noEmit` 和 Vite 构建，分别输出到自己的 `dist` 目录。`preview` 复用开发端口，请先停止开发服务器。默认构建指向本机；部署时按启用的应用配置[入口与资源基址](./apps/docs/deployment.md#端口与环境变量)。

生产构建可用 `VITE_SESSION_MODE=arch` 配合 HTTPS 同源代理连接真实 Auth。默认 `http` 适配器需提供 [API 基础地址和三个会话路径](./apps/docs/deployment.md#宿主会话配置)。工作台、任务和数据看板仍使用演示数据。

## 代码质量

- Prettier 统一格式化 JavaScript、TypeScript、Vue、样式和配置文件。
- ESLint 检查 JavaScript、TypeScript 和 Vue 代码；Stylelint 检查 SCSS、CSS 和 Vue 样式。各应用及 UI 包统一用 Dart Sass（`.scss`、`<style scoped lang="scss">`），运行时主题仍使用 CSS 变量。
- `settings/lint` 中的共享配置使用 TypeScript 编写，并由 `tsx` 加载；各工具入口保留 JS/MJS 兼容文件。`pnpm lint` 会检查这些配置的类型。
- Husky 在提交前运行 lint-staged，对暂存文件执行自动修复和格式化，并在提交信息阶段运行 Commitlint。

```sh
pnpm format
pnpm format:check
pnpm lint
pnpm lint:config
```
