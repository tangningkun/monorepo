# 任务 A · 自研表单与配套控件

[分期计划](./development-plan.md) · [任务 B](./parallel-b-request-auth.md) · [表单契约](./forms-and-controls.md) · [组件规范](./component-architecture.md) · [DataGrid](./data-grid.md)

**目标**　在 `@prism/ui` 交付 `PrismForm` 和 `PrismFormItem`。打开组件库的 `/form`，能新增、校验、保存和编辑任务，在表格中搜索、排序、翻页。所有操作可在本地独立运行。

**起点**　先用现有 Input、Select、Switch、Dialog 和 DataGrid 打通一次保存。随后补齐 Drawer、Message、RadioGroup 和 Textarea。B 的请求包、登录状态和真实后端都不作为开工条件。

**状态**　A1–A4 已完成本地前端验收。此次核查补齐了动态注册、规则变更和选项加载器移除时的异步失效处理，详见[前端验收记录](#前端验收记录)。真实后端和联合业务页面仍按文末约定另行联调。

## 修改范围

| 位置 | 本任务负责的内容 |
| --- | --- |
| [表单核心](../../packages/ui/src/form/core/)、[表单视图](../../packages/ui/src/form/view/) | 纯 TypeScript 字段与校验逻辑，Vue 表单和表单项 |
| [UI 包](../../packages/ui/) | 配套控件（现直接使用 Ant Design Vue）、`src/index.ts` 导出、双语文案、样式与 `tests/*.test.ts` |
| [组件库应用](../prism-library/) | 示例路由、交互演示、可复制源码、双语 API 和测试 |
| [表单契约](./forms-and-controls.md)、[组件规范](./component-architecture.md) | 实现后更新 API、完成状态和示例统计 |

只读复用[任务模型](../../packages/domain/src/tasks.ts)。示例在组件库内维护独立数据副本，避免改写真正的任务清单。保持 `prism-host`、`prism-tasks`、`packages/micro`、`packages/mock` 和根依赖文件不变。B 负责根脚本和锁文件。

## A1 · 先把表单的行为写成测试

- [x] 按[表单契约](./forms-and-controls.md)实现 `FieldPath<M>`、`fieldFor<M>()`、规则和注册表。`'title'` 与 `['title']` 算同一字段，嵌套路径用数组，字符串不拆点号。重复路径、非法路径和循环依赖给出可定位的错误。
- [x] 支持受控 `v-model` 与非受控 `initialValues`。单独保存重置基线。`reset()` 恢复基线，`reset(next)` 切换记录并替换基线，普通输入或外部回填不改基线。
- [x] 先计算可见性、禁用状态和依赖选项，再做必填、同步、异步和跨字段校验。默认失焦和提交时校验。`0`、`false` 是有效值，纯空白和空数组不通过必填。
- [x] 每个异步操作使用取消信号和序号。快速切换省份后，迟到的城市列表不能覆盖当前选择。加载失败保留原值并提供重试，未确认有效时阻止提交。隐藏字段保留值、清除错误并退出校验。
- [x] 在 `packages/ui/tests/` 覆盖上述场景，用可控制完成顺序的 Promise 验证乱序结果。核心逻辑可在 Node 下运行，避免依赖 Vue、DOM、存储或网络。

## A2 · 接入 Vue 和保存流程

- [x] 导出 `PrismForm`、`PrismFormItem` 和公共类型。支持 `fields` 配置、`#default="{ control }"` 搭配 `v-bind="control"` 的自由布局，以及局部插槽覆盖。复用同一注册表，避免重复渲染或重复绑定。
- [x] 支持顶部与左侧标签、多列和窄屏单列。标签、提示、错误与真实输入元素关联。提交失败后显示摘要并聚焦首个可操作的错误字段。中文组词期间回车不会提交。
- [x] 暴露 `validate`、`validateField`、`clearErrors`、`setErrors`、`focus`、`reset`、`submit`、`cancel`。原生提交和编程提交共用入口。校验期间快照变化则停止本次提交，保存中防重复。
- [x] 按下列接口交付。无 `submitAction` 时只通知 `submit`。有回调时由回调唯一执行保存，成功后触发 `success` 并更新基线。失败触发 `submit-error`，保留输入。重置、取消和卸载时停止旧请求并忽略迟到结果。

```ts
interface SubmitPayload<M> {
    model: Readonly<M>;
    activePaths: readonly FieldPath<M>[];
    dirtyPaths: readonly FieldPath<M>[];
}
type SubmitAction<M> = (payload: SubmitPayload<M>, signal: AbortSignal) => Promise<M>;
interface FieldIssue<M> {
    path?: FieldPath<M>;
    message: string;
    code?: string;
}
```

`activePaths` 只包含可见、启用且可编辑的字段。页面将它与业务白名单取交集，局部更新再与 `dirtyPaths` 取交集。记录 ID 由页面管理。保留 DataGrid 现有的批量 `load` / `save` 协议，避免在单元格内嵌套原生表单。

## A3 · 用五个示例验收表单

在 [catalog.ts](../prism-library/src/catalog.ts) 的 `fields` 组新增 `form` 页面，Form 和 FormItem 共用该页。在 [examples](../prism-library/src/examples/) 注册 `demos/*-demo.vue`、场景、`gallery.ts`、`api.ts` 和双语文案。每个示例能查看和复制真实源码。

| 示例 | 验收动作与预期结果 |
| --- | --- |
| 1. 配置式新增 | 用 `title`、`priority`、`done` 新建任务，空标题报错，未完成的 `false` 正常保留 |
| 2. 插槽式编辑 | 使用相同初值和输入，比较两种写法的提交快照。切换记录后重置只恢复当前记录 |
| 3. 条件联动 | 快速切换父选项，模拟后发先至、加载失败和重试。隐藏的必填项不阻止保存 |
| 4. 校验与重试 | 演示跨字段校验、异步查重和模拟保存失败。字段错误可定位，未知错误进摘要，双击只保存一次 |
| 5. 表单与表格 | 本地保存生成稳定数字 `id`，表格能查到新增行。排序、翻页后编辑该行，取消不污染原数据 |

- [x] 更新[组件库路由测试](../prism-library/tests/router.test.ts)。从目录派生页面集合并验证路径唯一性、独立与嵌入解析，以及场景文件无缺失、无重复、无遗漏；`form` 已加入五场景断言集合。本阶段验收时为 23 个公开页，其中 21 个组件详情页，共 80 个交互场景；最新数量见[组件架构](./component-architecture.md#查看示例与源码)。
- [x] **首个可交付版本**　前五个示例均通过，独立访问 `/form` 和宿主访问 `/library/form` 均可用。此时即可演示，无需等配套控件完成。

## A4 · 配套控件

| 顺序 | 交付与验收 |
| --- | --- |
| 1. `Drawer` | 复用 Dialog 的关闭守卫和焦点管理。在抽屉中编辑任务，Esc 和遮罩关闭都经过守卫，关闭后焦点回到触发按钮 |
| 2. `message` | 展示成功、失败及手动关闭。可被读屏识别。页面停用或卸载后清理计时器和实例 |
| 3. `RadioGroup` 与 `Radio` | 支持方向键、禁用项和受控更新，区分数字 `0` 与字符串 `'0'` |
| 4. `Textarea` | 支持字数限制、只读、中文输入和多行换行。普通回车保留换行 |

- [x] 每组配套控件提供 3–5 个双语示例和 API，验证浅色、深色、切换语言、键盘操作及 390px 宽度。弹层留在当前应用的容器内。上传组件待文件接口明确后另做。

## 独立启动与交付检查

从仓库根目录执行。两人应从同一份完整源码开始，包含当前尚未跟踪的应用和共享包。已安装依赖可跳过第一行。同一工作目录只需构建一次 Vite 配置。

```powershell
pnpm install --frozen-lockfile
pnpm --filter @setting/vite run build
pnpm --filter prism-library run dev
```

打开 [独立表单页](http://localhost:3104/form)。嵌入验收可复用 B 的[宿主表单页](http://localhost:3100/library/form)。若两边在同机不同目录，另开终端在 A 目录执行 `pnpm --filter prism-host exec vite --port 3200 --strictPort`，登录后访问 [备用嵌入页](http://localhost:3200/library/form)。

```powershell
pnpm exec tsx --test packages/ui/tests/*.test.ts apps/prism-library/tests/*.test.ts
pnpm --filter prism-library run build
pnpm lint
```

交付时附上测试与构建结果、两种访问方式的验证记录和未通过项。确认没有改动 B 的文件。合并后统一跑 `pnpm test`、`pnpm lint`、`pnpm format:check` 和 `pnpm build`，将已有格式问题与本次新增问题分开记录。

## 前端验收记录

本次核查保留已有表单、五个表单示例和四组配套控件；修改范围为[表单核心](../../packages/ui/src/form/core/form.ts)、[表单测试](../../packages/ui/tests/form.test.ts)及直接相关文档，未修改 B 的实现、根依赖或锁文件。

### 补齐的异步边界

新增三个可控制 Promise 完成顺序的回归用例，均先在原实现上复现失败，再修复并通过：

1. 校验期间注册或注销字段，取消旧校验与提交，避免旧快照绕过新字段。
2. 规则或其他行为配置变化，取消旧任务并清除旧错误；保留配置快照，识别调用方对原配置的修改，迟到校验不回写。
3. 替换或移除选项加载器，停止旧请求；移除时清理动态选项缓存，恢复静态选项，迟到列表不清空当前值，也不继续阻塞提交。

### 自动检查

| 检查 | 结果 |
| --- | --- |
| UI 与组件库相关测试 | 46/46 通过，其中表单核心 12/12 |
| `pnpm lint` | ESLint、Stylelint、共享配置和会话包类型检查通过 |
| `pnpm build` | 共享 Vite 配置、宿主及四个子应用类型检查和生产构建通过 |
| `pnpm test` | 106 项中 105 通过；下述宿主既有失败单独复现，未纳入 A 修复范围 |
| 格式检查 | 本次核心和测试文件通过；`pnpm format:check` 仍有下述 6 处现存差异 |

根测试未通过项是[动态发现测试](../prism-host/tests/discovery.test.ts)：在线恢复场景期望 `/desk/home?x=1`，实际 `/?x=1`。此次没有修改宿主逻辑，不宣称全仓测试通过。

当时的全仓格式差异位于[宿主偏好](../prism-host/src/stores/preferences.ts)、[组件库包配置](../prism-library/package.json)、[工作台入口](../prism-workbench/src/main.ts)、[Mock 控件数据](../../packages/mock/src/controls.ts)、旧共享面板（现已移除）和[Vite 环境读取](../../settings/vite/src/env.ts)。它们不属于本次 A 修改，未顺带格式化。

### 浏览器走查

复用独立 3104 与宿主 3100 的开发服务，使用开发 Mock；交互验收通过 Playwright 工具执行，尚未整理为 CI 浏览器回归套件。

| 范围 | 已验证 |
| --- | --- |
| 五个表单示例 | 空标题与首错聚焦、配置和插槽相同快照、切换记录后重置、乱序选项与重试、隐藏必填、异步查重、非法数字草稿、跨字段日期、服务端字段错误、失败保留输入、规范化回填与新基线 |
| 保存与取消 | 连续提交只保存一次；请求期间取消忽略迟到结果；保存锁定后切到任务应用，旧 DOM 真正卸载，返回后保存次数为 0、标题为空、无忙碌残留 |
| 表单与表格 | 新增、搜索、排序、翻页编辑、保存、取消、关闭重开草稿隔离；宿主内重复新增与取消；稳定数字 ID 由实现及核心测试核对 |
| Drawer | 独立草稿、保存和取消、Tab / Shift+Tab 循环、Esc 回焦点；关闭按钮、Esc、遮罩共用守卫；打开时卸载后无残留弹层，返回后的新草稿不含旧输入 |
| Message | 成功自动关闭、悬停暂停与离开恢复、错误手动关闭和重开、内嵌操作；切离后旧消息消失 |
| RadioGroup / Radio | 数字 `0` 与字符串 `'0'` 区分、方向键跳过禁用项、只读不更新、解锁后受控更新 |
| Textarea | 原生 80 字符上限、计数与清空、组词结束更新、Enter 换行、只读与解锁 |
| 展示与源码 | 五页均走查中英文、明暗与 390px：无页面横向溢出、表单单列、抽屉适配视口；源码为真实 SFC，复制显示成功反馈 |
| 嵌入生命周期 | 弹层位于当前应用容器内；跨应用卸载后挂载数为 1，无旧弹层或消息，重进创建新实例 |

IME 通过合成 composition 事件检查组词期间不提交及结束后更新，未声称完成真实操作系统中文输入法验收。示例表格是内存数据，跨应用卸载后恢复初始列表符合当前设计。真实后端、联合业务用例和 CI 浏览器回归仍待后续阶段。

## 两边完成后怎样联调

首个联合用例选 `prism-system` 的“新增用户”。本轮只约定前端示例，不创建该应用。下面的字段和权限码用于模拟测试，真实协议等后端确认后在适配器中转换。

```ts
type UserDraft = { username: string; displayName: string; enabled: boolean }
type UserRecord = UserDraft & { id: string }
type CreateUser = (input: UserDraft, signal: AbortSignal) => Promise<UserRecord>
```

1. 页面用 `hasPermission('system.user.create')` 决定是否提供新增入口。只有通过校验且具备权限时才调用 `createUser`。
2. 页面从表单快照按业务白名单和 `activePaths` 取值，保留 `enabled: false`。缺少必需字段时先处理缺项，透传本次 `signal`。成功后用返回的 `id` 更新列表，把规范化的可编辑字段作为表单新基线。
3. 模拟重名时，B 返回拒绝原因 `{ kind: 'validation', fields: [{ field: 'username', code: 'duplicate', message: '用户名已存在' }] }`。页面将已知 `field` 映射为 A 的 `path`，通过 `setErrors` 回显并保留草稿。未知字段进摘要。改名后重试只新增一条。
4. 联调人负责页面转换和端到端验证。A 不引入认证或请求包，B 不依赖表单类型。两边可各自按上述输入输出编写测试。
