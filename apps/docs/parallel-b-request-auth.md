# 任务 B · 统一请求、认证与权限

[分期计划](./development-plan.md) · [任务 A](./parallel-a-forms.md) · [现行架构](./architecture.md) · [路由设计](./routing-design.md) · [部署说明](./deployment.md)

**目标**　沿用 `prism-host` 的登录页，跑通登录、刷新恢复、按权限进入任务页面、受限操作、会话过期和退出。先用可替换的模拟接口验收。真实接口接入单独记录进度。

**交付状态：前端实现与模拟验收完成，真实认证后端待联调。** [宿主会话](../prism-host/src/session/index.ts)已替代旧的本地登录标记，复用原有登录控件。[授权目录](../prism-host/src/modules/access.ts)决定能访问哪些页面，[任务命令](../prism-tasks/src/features/tasks/commands.ts)在执行时检查操作权限。见[前端验收记录](#前端验收记录)和[待确认协议](#真实接口接入前核对)。

## 修改范围

| 位置 | 本任务负责的内容 |
| --- | --- |
| `packages/request` → `@prism/request`（新增） | HTTP 客户端、取消、超时、错误归一化和可注入的传输实现 |
| `packages/api` → `@prism/api`（新增） | 登录、读取当前用户、退出等业务调用，集中处理请求和响应字段转换 |
| `packages/auth` → `@prism/auth`（新增） | 会话状态、授权判断及 Vue 接入。注入会话接口以便独立测试 |
| [prism-host](../prism-host/)、[微前端桥](../../packages/micro/src/index.ts) | 组装依赖，接入登录、回跳、可访问页面、账户信息和只读权限快照 |
| [prism-tasks](../prism-tasks/src/)、[prism-workbench](../prism-workbench/src/pages/) | 任务列表和看板作为试点。工作台同步当前用户信息及相关快捷入口的权限 |
| [根脚本](../../package.json)、相关包清单、`pnpm-lock.yaml` | 登记工作区依赖和新包检查命令。根据实现更新架构、路由和部署说明 |

B 统一维护本次依赖变更。在 B 的测试目录或开发适配器中放置角色样本，不改 A 使用的任务模型。保持 `packages/ui`、`apps/prism-library` 及其文档不变。请求层不导入 Vue、路由、UI 或权限包。业务 API 依赖请求层，宿主负责把业务 API 注入会话模块。

## B1 · 固定前端接口，用可控响应测试

以下是[会话 API](../../packages/api/src/index.ts)和[请求客户端](../../packages/request/src/index.ts)采用的前端契约。后端路径、鉴权方式和返回结构仍待确认。

```ts
interface SessionView {
    readonly user: { readonly id: string; readonly displayName: string };
    readonly roles: readonly string[];
    readonly permissions: readonly string[];
}

interface SessionApi {
    signIn(input: { username: string; password: string }, signal: AbortSignal): Promise<SessionView>;
    current(signal: AbortSignal): Promise<SessionView | null>;
    signOut(signal: AbortSignal): Promise<void>;
}

type RequestFailure =
    | { kind: 'aborted' | 'timeout' | 'network' }
    | { kind: 'unauthorized' | 'forbidden' | 'server'; status: number; message: string }
    | { kind: 'validation'; fields: { field: string; code?: string; message: string }[] };
```

- [x] 提供 `createClient` 和类型化 `request<T>`，支持基础地址、查询参数、JSON、调用方 `AbortSignal`、超时和空响应。为文件上传和下载保留 `FormData`、`Blob` 处理路径。组件只接收结果或结构化错误。
- [x] 在传输层区分主动取消、超时和断网。取消不弹失败提示。重复读取按调用方指定的键取消过期请求。写操作在业务入口防重，结果不明时不自动重发。
- [x] 用可控制完成顺序的模拟传输覆盖成功、空响应、异常内容、字段错误、401、403、超时和主动取消。为 `SessionApi` 准备开发和测试实现，隔离现有演示账号。
- [x] 生产模式显式读取配置，缺少必要配置时显示可诊断的未配置状态，禁止自动切回模拟登录。避免把演示密码、真实凭据或内部密钥写进发布产物和日志。

### 请求与会话的取消责任

- 请求层只在同一个客户端内对 GET、HEAD 的 `latestKey` 生效；不同键独立，写入不替换同键请求也不自动重发。一个截止时间覆盖传输、成功正文和业务错误正文。调用方主动取消返回 `aborted`，到期返回 `timeout`，读取完整的字段错误返回 `validation`。发送后失败或超时不能说明写入未执行，先核对结果再决定是否重新提交。
- 保护操作通过 `session.run` 获取当前会话信号，并将它与页面信号合并后交给请求层。退出、会话过期或权限快照变化会取消旧作用域；未转发信号的调用不会提前停下，但迟到成功及错误都不能发布，也不能触发新会话的退出或无权提示。操作结果交付之后的异步处理、页面状态和缓存由调用方释放；宿主另按已确认的账号隔离工作区缓存。
- [串联回归](../../packages/auth/tests/session.test.ts)仅注入会话与传输替身；[超时和错误回归](../../packages/request/tests/request.test.ts)用本地响应流覆盖未完成的正文。不依赖实际服务。

## B2 · 宿主接管会话生命周期

- [x] 在 [main.ts](../prism-host/src/main.ts) 初始化单一会话实例。首次导航等待恢复完成，多个调用共享一次 `current`。将恢复中、已登录、匿名、恢复失败分开，断网时给出重试入口。路由就绪前只等待会话恢复，避免守卫等待尚未启动的模块发现。
- [x] 在 [登录页](../prism-host/src/pages/login/index.vue) 将模拟延迟和同步判断换成异步调用。保留现有输入校验、忙碌反馈、双语、主题切换动画及取消能力。登录失败留在当前页，重复点击只发一次请求。
- [x] 沿用 `returnPath` 对已启用来源的判断，保留合法的查询串和锚点。登录后再校验目标权限。用户无权访问时给出明确提示和可访问入口。模块暂时离线时保留深链和重试能力。
- [x] 受保护接口并发返回 401 时只失效一次、只回到登录页一次。登录接口本身的 401 只报告登录失败。403 保留会话并展示无权操作。刷新协议明确前不预设令牌续期。
- [x] 退出时停止在途请求，清理账户、权限、页面缓存、标签、模拟任务、通知和锁屏状态，保留语言、时区及主题偏好。上一个账号的迟到响应不能覆盖新账号。头像菜单、锁屏和工作台资料使用同一用户快照。

## B3 · 从页面到操作验证权限

- [x] 提供 [usePermission()、hasPermission(code)、hasRole(role)](../../packages/auth/src/permissions.ts)。在模板中使用响应式判断控制入口，操作处理函数再次判断。未加载权限时不展示受限内容，实际业务接口仍须服务端校验。
- [x] 保留原始模块发现结果，按 [ShellPage.key](../prism-host/src/modules/registry.ts) 建立权限映射，生成当前用户可访问的页面列表。默认页、侧栏、搜索、快捷入口、标签恢复、路由守卫和子应用挂载都使用同一判断。不能通过隐藏菜单代替拦截直接访问。
- [x] 没有可访问页面时展示稳定的无权限页并可退出。撤权后关闭失效标签、清除对应缓存，浏览器后退无法重新展示旧内容。通过 `prism-library:demo` 明确授权组件库演示页，保证 A 可用 `admin` 打开组件库。
- [x] 在 `HostBridge` 增加可选只读快照和订阅接口，由 [createHost](../prism-host/src/runtime/qiankun.ts) 提供。只传必要资料和权限，不跨应用共享 Vue 实例、可变 store 或令牌。子应用卸载时取消订阅，旧子应用能继续运行。
- [x] 在 [任务列表](../prism-tasks/src/pages/list/index.vue)、[看板](../prism-tasks/src/pages/board/index.vue) 和 [任务编辑入口](../prism-tasks/src/components/task-workspace.vue) 验证权限。检查新增、编辑、删除、勾选、批量完成和拖动等写入口。独立开发使用显式模拟身份，正式环境缺少权限来源时不得默认放行写操作。

### 本地验收矩阵

[开发身份](../prism-host/src/session/demo.ts)仅用于本地测试。在[开发登录页](http://localhost:3100/login)点击「一键填入」，保留演示密码，用户名用 `admin`（完整权限）、`reader`（只读列表）或 `guest`（无页面权限）。先退出再切换账号。

`prism-tasks:list` 和 `prism-tasks:board` 是页面权限码。[操作权限](../../packages/auth/src/permissions.ts)另分为 `tasks.create`、`tasks.edit`、`tasks.delete`、`tasks.move`。新建非待处理任务或编辑时改变状态还需 `tasks.move`。工作台日程使用同一套权限。

| 身份或故障 | 操作 | 预期结果 |
| --- | --- | --- |
| 未登录 | 直接打开 `/tasks/list?q=plan#today`，登录并刷新 | 回到原地址，参数和锚点保留，刷新只恢复一次会话 |
| 完整权限 | 打开任务列表、看板并修改一项任务 | 两页可访问，写入成功，搜索与标签行为正常 |
| 只读用户 | 只授予任务列表读取权限，尝试修改并直接打开 `/tasks/board` | 可查看列表，不能写入，看板不挂载，仍保持登录 |
| 无页面权限 | 登录、刷新、后退 | 有明确提示和退出入口，不反复跳转 |
| 会话过期或撤权 | 同时触发两个 401，再单独模拟 403 | 401 合并处理，403 保持会话，旧页面不越权显示 |
| 离线或切换账号 | 让模块离线后恢复，或退出后再释放旧响应 | 离线可重试，原目标可恢复，旧账号数据不回写 |

## 独立启动与交付检查

从仓库根目录执行。两人应从同一份完整源码开始，包含当前尚未跟踪的应用和共享包。B 新增工作区包或修改清单后执行 `pnpm install`，一并交付锁文件。同一工作目录只需构建一次 Vite 配置。

```powershell
pnpm install
pnpm --filter @setting/vite run build
pnpm --filter prism-host --filter prism-tasks --filter prism-workbench --parallel run dev
```

打开 [登录页](http://localhost:3100/login)、[任务列表](http://localhost:3100/tasks/list) 和 [任务看板](http://localhost:3100/tasks/board)。上述命令占用 3100、3101 和 3103，A 可独立使用 3104。未启动的子应用可能显示离线。两边共用一份项目时也可只启动一次 `pnpm dev`。

- [x] 在[会话测试](../../packages/auth/tests/session.test.ts)和[宿主测试](../prism-host/tests/)覆盖会话恢复、回跳、撤权和退出。在[任务测试](../prism-tasks/tests/tasks.test.ts)验证只读用户无法触发写操作。三个新包的 `tests/*.test.ts` 已纳入根 `test` 脚本，ESLint 和类型检查范围已扩展。
- [x] 运行以下命令并附上结果、模拟账号切换方式、矩阵验证记录和待确认协议。模拟验证通过后即可交付前端部分。

```powershell
pnpm test
pnpm lint
pnpm --filter prism-host --filter prism-tasks --filter prism-workbench -r run build
```

### 前端验收记录

本次使用开发模拟身份和浏览器受控 HTTP 响应，未连接真实认证后端。以下为任务 B 独立验收结果，不替代合并后的全量检查。

| 检查 | 结果 |
| --- | --- |
| `pnpm test` | **103/103 通过**，无跳过或取消。包含[请求 8 项](../../packages/request/tests/request.test.ts)、[API 4 项](../../packages/api/tests/session.test.ts)、[认证 7 项](../../packages/auth/tests/session.test.ts)及宿主、任务等回归。 |
| `pnpm lint` | ESLint、Stylelint、配置和三个新包的类型检查通过，无警告。 |
| 上述三个应用的生产构建 | 宿主、任务清单、工作台均通过 `vue-tsc --noEmit` 和 Vite 构建。 |
| `pnpm format:check` | **未通过**。当时报告 6 个 B 范围外文件：[宿主偏好](../prism-host/src/stores/preferences.ts)、[组件库配置](../prism-library/package.json)、[工作台入口](../prism-workbench/src/main.ts)、[模拟选项](../../packages/mock/src/controls.ts)、旧共享面板（现已移除）和 [Vite 环境读取](../../settings/vite/src/env.ts)。当时未改写这些文件。 |

**开发环境浏览器验收**

| 场景 | 实际结果 |
| --- | --- |
| 未登录深链与 `admin` | 访问 `/tasks/list?q=plan#today` 先进入登录页。错误凭据留在登录页，正确登录和刷新均保留原查询串与锚点。新增任务后可在看板迁移状态，搜索可进入组件库。 |
| `reader` | 首页为任务列表，无新增、编辑、删除、勾选或批量入口。直达 `/tasks/board?x=1#forbidden` 保留地址和会话，提示无权且未挂载看板；刷新和前进后退不绕过限制。[任务命令测试](../prism-tasks/tests/tasks.test.ts)也验证只读和撤权后拒绝写入。 |
| `guest` | 登录、刷新和后退均有明确无权提示与退出入口，不循环跳转，不挂载业务页面。 |
| 离线、退出和切换账号 | 暂停数据看板注册响应后深链保留，恢复并重新检测可打开原报表。主动退出后后退不能恢复业务页面；换账号后无旧任务、通知或标签，主题和语言保留。 |
| 独立开发 | 任务新增后删除，数量从 5 到 6 再回到 5；工作台新增及完成日程后刷新，状态保留，用户问候正常。 |

**受控 HTTP 验收**：在本机 HTTP 模式宿主中，仅拦截浏览器的当前用户请求。首次恢复和手动重试后，切回标签页触发后续权限刷新。响应按以下顺序返回：

1. `503` → `200`：恢复失败显示重试入口，重试成功回到 `/tasks/board?q=plan#today`。
2. `403`：提示无权操作，保留会话、原地址和已挂载的看板实例。
3. `200`：同账号撤销看板和写权限，保留原地址，卸载看板并移除无权标签。
4. `401`：提示会话过期，回到登录页，`redirect` 保留查询串和锚点，工作区缓存已清空。

浏览器验证的是单次 401。**并发两个 401 只触发一次失效**、旧账号迟到响应隔离、恢复请求共享、重复登录与取消由[会话自动化测试](../../packages/auth/tests/session.test.ts)验证。

**生产预览**：宿主、任务清单、工作台共扫描 17 个产物文件，未匹配已知开发认证标记。宿主未配置接口时，中英文诊断均可见，无登录表单、演示入口或业务挂载。生产独立运行时，任务列表无写入口、看板卡片不可拖动且无法修改状态，工作台日程无新增、改期或勾选入口。该检查不表示业务模拟数据已替换。

### 真实接口接入前核对

与 `prism-arch` 对齐登录、当前用户和退出的路径与请求体，会话传递和过期策略，角色及页面、操作权限的映射，分页与字段错误结构。接入后用真实账号重跑验收矩阵，检查发布配置、演示凭据和失败回退行为。记录模拟验证与真实联调各自的结果。两份任务合并后统一执行 `pnpm test`、`pnpm lint`、`pnpm format:check` 和 `pnpm build`，将已有格式问题与本次新增问题分开记录。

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
