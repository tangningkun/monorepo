# Prism Web 微前端架构

[快速开始](../../README.md) · [接入子应用](./development.md) · [部署与排障](./deployment.md)

项目采用 **Vite + Vue 3 + TypeScript + Qiankun + Pinia**，由 [pnpm 工作区](../../pnpm-workspace.yaml) 管理依赖。一个模块是一套能独立打开的 Vue 应用，有自己的入口 HTML、状态和构建产物，按需使用 Vue Router。主应用不导入子应用的页面源码，只在用户进入对应路径时加载。当前布局一次展示一个子应用。

平台页面属于 Host：登录、首页以及 `arch` 模式下的[用户管理](../prism-host/src/pages/users.vue)。[内置目录](../prism-host/src/modules/native.ts)与在线微应用合并后执行同一页面授权过滤，统一生成导航、搜索、收藏和标签。Host 页使用 `kind: 'host'`，没有远程 `entry`，路由直接懒加载 Host 视图；只有 `kind: 'micro'` 的目标交给 Qiankun。用户管理保留 `/system/users` 和 `prism-system:users` 标识，但不需要原系统管理子应用或 3105。

## 可信来源与运行时发现

```mermaid
flowchart TD
    S[宿主来源表与环境变量] --> V[resolveSources 校验并排序]
    V --> D[浏览器并行探测启用来源]
    A[子应用展示信息与可选页面目录] --> P[共享 Vite 工厂]
    P --> J[prism.manifest.json]
    J --> D
    D -->|校验通过| R[有序在线应用和公开页面]
    R --> F[按页面键过滤的授权目录]
    U[宿主会话与只读权限快照] --> F
    F --> N[菜单、搜索、标签、工作台快捷入口]
    F --> H[增量同步 Vue Router 记录]
    N --> H
    H -->|确认当前页面仍获授权| Q[loadMicroApp]
    Q -->|入口 HTML、资源、容器和通信接口| M[当前子应用]
    M -->|导航请求| H
```

1. **宿主确定来源。** [宿主 Vite 配置](../prism-host/vite.config.ts) 读取 [manifest(env)](../prism-host/src/modules/manifest.ts)，经 [resolveSources](../prism-host/src/modules/registry.ts) 校验后注入 `__MICRO_SOURCES__`。宿主不导入子应用目录，也不扫描任意站点。新增来源或改变入口、前缀、启停、排序、固定策略需重启开发宿主或重新构建发布宿主。
2. **子应用声明能力。** 每个子应用把 `ApplicationRegistration` 对象作为 `createViteConfig(config, registration)` 的第二个参数。[Vite 工厂](../../settings/vite/src/index.ts) 自动添加顶层 `version: 1`，开发时响应 `/prism.manifest.json`，构建时输出 `dist/prism.manifest.json`。JSON 和视图随应用一起发布，无需后端或手写第二份清单。来源和协议不变时，加页、改组和改标题不必重建宿主。
3. **浏览器发现在线集合。** [主入口](../prism-host/src/main.ts) 等路由就绪并挂载宿主，安装动态路由同步和按需加载监听，再启动[发现器](../prism-host/src/modules/discovery.ts)。立即并行请求各 `new URL('prism.manifest.json', source.entry)`，使用 `cache: 'no-store'`；每 5 秒再探测，每轮共用 2.5 秒超时。进行中再触发会复用本轮请求。
4. **按轮更新。** 单个来源失败不影响其他来源。整轮结束后按来源顺序而非响应先后发布[在线列表](../prism-host/src/modules/index.ts) `onlineModules`。规范化后的注册内容相同就复用原对象；顺序和对象均未变时不更新列表。
5. **按用户授权。** [页面过滤器](../prism-host/src/modules/access.ts)将在线页面与会话权限取交集，得到 `modules`，再展开为 `pages`。多页应用按 `${name}:${id}` 授权，单页应用按模块名授权；`prism-library:demo` 特许访问组件库全部演示页。没有权限快照时目录为空。过滤后页面未变的模块保持引用，避免重复注册和挂载。

## 模块边界

| 位置 | 负责 | 不负责 |
| --- | --- | --- |
| [主应用](../prism-host/src/) | 会话 API、登录回跳、平台用户管理、页面授权、主题、发现、导航、浏览器历史、容器、加载提示、通知 | 业务子应用页面及其内部状态 |
| [@prism/request](../../packages/request/src/index.ts) | 类型化 HTTP 客户端、可替换传输、取消、超时和错误归一化 | Vue、UI、路由、认证和权限 |
| [@prism/api](../../packages/api/src/index.ts) | 基于请求客户端实现会话接口，校验、转换并筛选业务字段 | 保存会话或控制界面 |
| [@prism/auth](../../packages/auth/src/index.ts) | 使用注入的 `SessionApi` 管理会话、受保护请求、只读快照及 Vue 权限判断 | 固定业务接口地址、导航和提示 UI |
| [@prism/stores](../../packages/stores/src/index.ts) | 安装和释放应用专属 Pinia、按字段持久化、账号级 Store 重置 | 业务 Store、会话和权限事实来源 |
| [工作台](../prism-workbench/src/) | 应用总览（指标、趋势、待办与在线快捷入口）、日程中心、消息调试、运行信息 | 维护另一份模块清单 |
| [数据看板](../prism-analytics/src/) / [任务清单](../prism-tasks/src/) | 趋势分析与经营报表 / 任务列表与任务看板 | 直接访问其他子应用实例 |
| [组件库](../prism-library/src/) | 综合示例、图标、16 个组件的 63 个交互示例、源码和双语 API | 代替共享包实现控件或表格 |
| [@prism/ui](../../packages/ui/index.ts) | 主题变量、共享组件、Lucide 与离线 Iconify 注册表 | 应用路由和业务数据 |
| [@prism/mock](../../packages/mock/index.ts) | 指标、任务、通知等模拟数据及延迟工具 | 用户认证、远程持久化 |
| [@prism/micro](../../packages/micro/src/index.ts) | 注册类型、`HostBridge`、`MicroContext`、挂载与清理；为每次挂载安装独立 Pinia，提供可选路由工厂和页面出口 | 业务视图、业务 Store |
| [@setting/vite](../../settings/vite/src/index.ts) | Vue 插件、别名、端口、Qiankun 插件、注册 JSON 和资源地址 | 业务模块列表和路由排序 |

`@prism/micro` 在工作区中以 TypeScript 源码被应用消费，`@setting/vite` 先用 `unbuild` 生成构建工具。`dedupe: ['vue']` 让同一次 Vite 构建中的适配器和应用引用同一份 Vue，并不保证跨独立构建产物共享 Vue 实例。

## 清单契约

### 宿主管理的来源

[ModuleSource](../prism-host/src/modules/registry.ts) 中的接入策略只由宿主决定。当前顺序为工作台 10 → 数据看板 20 → 任务清单 30 → 组件库 40。

| 字段 | 必填 | 约束与含义 |
| --- | --- | --- |
| `name` | 是 | 以小写字母开头，其余为小写字母、数字和分段连字符。所有项（含停用项）唯一；与子应用 Qiankun 插件名一致。`prism-system` 保留给 Host 内置目录。 |
| `entry` | 是 | 子应用 HTTP(S) **目录**地址，自动补结尾 `/`；不带用户信息、查询参数、锚点或文件名。目录入口返回子应用 HTML，注册文件放在同一目录。 |
| `enabled` | 否 | 仅布尔值 `false` 停用。停用项验证名称后跳过，不进入主应用的注册表。 |
| `basePath` | 否 | 主应用中的路由前缀，默认 `/app/${name}`。每段只用小写字母、数字、`_`、`-`；以 `/` 开头，无尾斜杠。不能是 `/`、`/login`、`/system` 或后两者的子路径。 |
| `legacyBasePath` | 否 | 历史前缀，格式与保留路径限制同 `basePath`。启用项的所有新旧前缀均不能相同或互相嵌套，包括同一模块自己的两个前缀。 |
| `order` | 否 | 有限数值，缺省为 0，升序排列，同序保留声明顺序。 |
| `pinned` | 否 | 首次打开工作区时固定该模块的默认页；当前为数据看板。不是首页优先级。 |

重名、前缀相同或嵌套（如 `/sales` 和 `/sales/orders`）会使启动或构建失败。`/sales` 与 `/sales-next` 可共存。来源校验不探测服务是否在线。

### 子应用发布的注册信息

[ApplicationRegistration](../../packages/micro/src/registration.ts) 只包含可序列化的公开信息。宿主的 `parseRegistration` 先核对 JSON 顶层 `version === 1`、`name === source.name`，再提取下列字段；远端不能改写入口、前缀、启停、模块顺序或固定策略。

- `title` 非空，`description` 是工作台卡片说明，可为空字符串；可补 `titleEn`、`descriptionEn`。`icon` 推荐[注册名称](../../packages/ui/icons.ts)，如 `dashboard`、`mdi:chart-areaspline`，兼容旧的 `24 × 24` SVG `path d`。缺省或未知名称显示 `grid`。
- 单页应用省略 `catalog`，默认地址为来源前缀。多页应用声明 `catalog: { defaultId, pages, groups? }`，`defaultId` 必须指向公开页。宿主将前缀与该页的相对 `path` 拼成默认地址，若此页无权则选模块内首个授权页。Host 首页 `/` 展示**在线且有权访问**的应用，点击应用进入其授权默认页。
- 页面与组各自要求 `id` 唯一（英文字母、数字、`_`、`-`）、`title` 非空，可有 `titleEn`、`icon` 和有限的 `order`。页面 `path` 唯一，可由多段同样字符组成，用 `/` 分隔，无首尾斜杠。`group` 必须引用已有组，分组不改变 URL。详见[页面和分组](./routing-design.md#页面和分组)。

## 应用改名与旧链接

前端工作区名为 `prism-web`，界面品牌为 Prism Web。技术标识用于构建和注册，业务路径用于书签和导航，静态资源从 `entry` 加载。三者不要互相推导。

| 原目录 / 包名 | 现目录 / 包名（子应用也是注册名） | 兼容的旧前缀 | 规范入口 |
| --- | --- | --- | --- |
| `mortal-micro-base` | [prism-host](../prism-host/) | `/` | `/`（Host 首页） |
| `mortal-sub-demo01` | [prism-workbench](../prism-workbench/) | `/app/mortal-sub-demo01` | `/workbench` → `/workbench/home` |
| `mortal-sub-demo02` | [prism-analytics](../prism-analytics/) | `/app/mortal-sub-demo02` | `/analytics` → `/analytics/overview` |
| `mortal-sub-demo03` | [prism-tasks](../prism-tasks/) | `/app/mortal-sub-demo03` | `/tasks` → `/tasks/list` |

[路由守卫](../prism-host/src/router/index.ts) 对已登录访问按完整路径段转换旧前缀，使用 `replace` 避免后退再次经过旧地址。旧根地址去掉尾斜杠，再按默认页规则跳转。子路径、查询参数和锚点随地址保留，无需为旧址另挂载应用。

**组件页面迁移**：工作台和组件库来源都启用时，原 `/workbench/controls`、`/workbench/icons`（也包括更早的 `/app/mortal-sub-demo01/controls`、`/app/mortal-sub-demo01/icons`）分别转到 `/library/controls`、`/library/icons`。仅匹配这两页，可带尾斜杠。例如 `/app/mortal-sub-demo01/icons?from=nav#preview` → `/library/icons?from=nav#preview`。其他工作台页面仍在 `/workbench` 下。独立站请直接使用组件库 3104。

旧登录链接的 `redirect` 也经过[站内地址校验与转换](../prism-host/src/router/auth.ts)。相似前缀（如 `demo010`）、已停用模块都不匹配；已登录时直接访问未知模块会显示未找到或空状态，作为无效回跳目标时则回到 `/`。域名、入口环境变量和注册名迁移见[发布说明](./deployment.md#改名版本的发布与回滚)。

共享业务包从 `@mortal/*` 改为 `@prism/*`，工具包仍用 `@setting/*`。旧 URL 兼容不等于旧 import 或旧注册名兼容。主题和任务沿用 `mortal:mode`、`mortal:accent`、`mortal:mock:tasks`。旧登录标记 `mortal:mock:signed-in` 已废弃，宿主同步缓存时将其移除。

## 登录与会话

[宿主](../prism-host/src/session/index.ts)创建唯一的[会话实例](../../packages/auth/src/index.ts)。开发时显式选择 `mock` 才加载[模拟接口](../prism-host/src/session/demo.ts)，只在当前标签页保存模拟用户 ID，不保存密码或授权列表。生产依赖[HTTP 会话配置](./deployment.md#宿主会话配置)，缺项时进入 `unconfigured`，不回退到模拟登录。

1. **首次导航**：[守卫](../prism-host/src/router/index.ts)等待共享的 `current` 请求，不等待模块发现。恢复成功发布用户快照；空会话或 401 进入匿名状态；其他失败显示重试入口。登录页使用独立命名视图，保留 `#micro-container` 供卸载，不挂载业务应用。
2. **登录与回跳**：重复提交共用在途请求，登录接口的 401 只报告登录失败。`returnPath` 按启用来源校验站内地址，保留查询串和锚点。登录后再校验页面权限；目标离线时可原地重试，在线但无权时显示提示。
3. **运行中更新**：浏览器标签页重新可见时刷新当前用户。同账号资料或权限变化时取消旧请求并发布新快照；身份消失或账号改变时要求重新登录。受保护请求由 `session.run()` 执行，403 提示无权操作但保留身份，并发 401 只触发一次过期回跳。
4. **会话结束**：过期保留原地址，主动退出直接回 `/login`。两者都会取消在途请求、清空身份和授权目录、卸载微应用及页面缓存。主动退出先清本地状态，再调用远程退出；失败会提示，不恢复旧会话。旧请求即使迟到也不能覆盖新账号。

[缓存归属](../prism-host/src/session/cache.ts)由 `prism:workspace-owner` 标记，仅用于隔离本标签页的数据，不作为登录依据。同一用户刷新时保留工作区；匿名或更换账号时清理标签、收藏、最近访问、模拟任务、通知和锁屏缓存，同步重置账号级 Store。语言、时区、主题和用户选择记住的用户名保留。

## 状态所有权

- [Host Store](../prism-host/src/stores/) 管理时区、侧栏偏好、布局、标签、微应用加载状态和通知。标签只保存页面键、固定状态和完整路由；首轮发现完成后按当前授权目录恢复，之后移除离线或失权的页面。用户、权限和在线目录仍分别由 `@prism/auth` 与发现器提供，不写入 Pinia 副本。
- Host 与每个独立或嵌入应用各自创建 Pinia。`HostBridge` 只传接口与快照，不传 Store、Pinia 或 Vue 响应式对象。`@prism/ui` 继续统一管理主题、字号和语言。
- 同模块切页及局部刷新不更换 Pinia；局部刷新仅重建指定页面。分析概览与报表共享本次挂载的分析历史，各自的周期、日期筛选和图表光标仍是页面状态。整体卸载释放实例和 Store 订阅，重新进入时重新创建。

具体接入见 [Pinia 状态管理](./development.md#pinia-状态管理)。

## 主题与数据共享

[主入口](../prism-host/src/main.ts) 挂载前执行 `initTheme()`，读取 `localStorage` 中的 `mortal:mode` 和 `mortal:accent`。缺少有效模式时按启动时的系统偏好选择；无效主题色回退到蓝色。[主题控制器](../../packages/ui/sys-ui-theme-controls.vue) 更新文档根节点的 `data-prism-mode` 和 `--m-solid`。嵌入应用继承 [CSS 变量](../../packages/ui/style.scss)，不需要跨包共享 Vue 响应式对象，也不需要重新挂载。

独立运行时由 `createMicroApp` 初始化主题，页面显示 `SysUiStandaloneBar`。`localStorage` 按源隔离，`sessionStorage` 还按标签页隔离。嵌入工作台和任务清单在同一标签页的主应用源读写 `mortal:mock:tasks`，切换应用后重新加载；独立端口与主应用不同源，不会自动同步。接入方法见[共享样式与主题](./development.md#共享样式与主题)和[使用模拟数据](./development.md#使用模拟数据)。

## URL 与浏览器历史

以工作台为例，三个地址用途不同：

| 地址 | 使用方 |
| --- | --- |
| `http://localhost:3101/` | Qiankun 获取入口 HTML；用户也可独立打开 |
| `/workbench` | 宿主识别该模块的 `basePath` |
| `/workbench/about?tab=debug#info` | 浏览器实际地址，宿主匹配公开页，子应用加载对应视图 |

[宿主路由](../prism-host/src/router/registration.ts) 按授权目录动态注册页面，微应用路由指向同一个 [MicroContainer](../prism-host/src/components/micro-container.vue)，Host 内置路由指向对应的本地视图。挂载前按 `meta.moduleName` 和当前路径选择模块；多页应用还要核对页面键。四个子应用在嵌入时用 Memory History，通过导航桥与宿主同步完整地址。只有宿主写浏览器历史；独立运行时改用以部署目录为基址的 Web History。完整授权时，`/analytics` 和 `/tasks` 分别进入 `/analytics/overview` 和 `/tasks/list`。详见[统一页面导航](./routing-design.md)。

## 生命周期与通信

```mermaid
sequenceDiagram
    participant H as 主应用
    participant Q as Qiankun
    participant A as 子应用适配器
    participant V as Vue 实例
    H->>Q: 当前页在线且已获授权，调用 loadMicroApp
    Q->>A: 首次加载入口并 bootstrap
    Q->>A: mount({ container, basePath, host })
    A->>V: 创建 Vue 和 Pinia、安装权限订阅、setup、挂载
    V-->>H: host.notify 或 host.openModule
    H->>Q: 切换模块、离线、撤销页面权限或会话结束
    Q->>A: unmount
    A->>V: app.unmount()、取消订阅并释放 Pinia
    A->>A: 调用 setup 返回的清理函数
    Note over Q,V: 再次进入时重新创建 Vue、路由和 Pinia
```

- [加载器](../prism-host/src/utils/qiankun/index.ts) 在 `startMicroApps` 中启动 Qiankun，关闭预取并启用实验性样式隔离。它监听已确认路由对应的[授权目标](../prism-host/src/modules/access.ts)。目标变化时立即递增 `revision`，使旧实例的通信接口失效；队列串行卸载旧实例、销毁页面缓存并清理挂载点，只为最后确认的目标创建容器并调用 `loadMicroApp`。登录页可探测 JSON，但不加载业务脚本。
- 同模块内切换已授权页面不重挂。当前模块离线、注册内容或获授权的页面集合变化时卸载旧实例，当前页仍获授权才重新挂载。仅操作权限变化时，通过订阅更新入口和操作判断。
- `createMicroApp(App, setup?, messages?)` 每次挂载新建 Vue 和 Pinia、安装国际化、提供上下文。`setup(app, context, pinia)` 可在组件外显式访问本次实例。独立模式直接挂载本页的 `#app`；嵌入时只在传入容器内查找 `#app`，找不到就报错，不能回退到宿主根节点。嵌入时用 Qiankun 实例名设置 Vue 的 `idPrefix`，避免 `useId()` 生成的表单、弹窗标题等 ID 与宿主重复。卸载时取消订阅、卸载 Vue、释放 Store，再执行 `setup` 返回的清理函数。
- `useMicro()` 返回 `{ basePath, host }`，独立时 `host` 为 `undefined`。`host.openModule(name)` 仅打开当前用户有权访问的在线模块的默认页。`host.notify(message)` 显示约 3.5 秒，后续消息会替换它。已失效的实例不能发起导航或通知。
- `host.modules` 是按当前会话授权过滤的只读可用列表，包含在线微应用和已启用的 Host 内置模块。内置模块没有 `entry`，快捷入口通过 `host.openModule` 导航，不显示独立站点链接。[工作台](../prism-workbench/src/pages/micro/home.vue) 用本地 `shallowRef` 保存初值，通过 `host.onModulesChange?.(listener)` 更新，卸载时调用返回的取消函数。语言、页面导航和缓存失效也通过约定的接口同步，不依赖跨构建的 Vue 响应式对象或 Qiankun `update`。
- `host.session?.current()` 返回只读用户、角色和权限快照，失效实例只能读到 `null`。[权限适配器](../../packages/auth/src/permissions.ts)通过 `host.session?.subscribe(listener)` 更新子应用自己的响应式引用，卸载时取消订阅。桥上不传令牌、Vue 实例或可变状态库。嵌入时缺少权限桥或生产独立运行时，任务写操作默认拒绝；[独立开发身份](./development.md#请求会话与权限)须显式启用。

## 失败与隔离边界

认证未配置或恢复失败时，宿主在登录页显示诊断。已登录但目标页在线且无权时，保留原地址并提供返回 Host 首页的入口。账号没有获授权的在线应用时，首页显示对应的目录状态，用户可以在账户菜单退出。

发现阶段区分探测中、全部停用、全部离线、当前来源离线和未知地址。请求超时、非成功状态、非 `application/json`（包括返回 200 的 HTML）、无效 JSON 或注册校验失败均视为该来源离线，撤销路由并隐藏入口。已知来源的深链保留，可手动重新检测；恢复后重新核对页面权限，有权才自动打开。

JSON 在线不代表 HTML、脚本和样式都能加载。加载超过 10 秒仅显示等待提示，不主动取消；加载错误按模块显示，修复资源后刷新重试。具体步骤见[部署与排障](./deployment.md)。

主应用启用 Qiankun 的实验性样式隔离，但 `vite-plugin-qiankun` 使用动态 ESM 导入和全局生命周期映射。不要依靠沙箱隔离任意脚本或所有样式；仅接入可信应用。给样式、存储键和事件名加模块前缀，并在卸载时主动清理副作用。停用模块影响主应用入口，不是权限控制，也不会关闭子应用自己的网址。
