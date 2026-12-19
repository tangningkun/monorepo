# Prism Web 接入 Prism-Arch

Prism Web 的 `arch` 模式使用 Auth Host 的同源浏览器会话。首页由真实账号权限生成。拥有 `Arch.Identity.Manage` 的账号可以在 Host 内置的 `/system/users` 页面查看、新增和编辑当前租户的用户，并启用或停用账号。用户管理随 Host 构建和发布，不再依赖系统管理子应用或 3105 服务。

## 联合开发与当前边界

后续按[联合开发方案](./development-plan.md#联合开发边界)推进：业务只接真实接口，静态数据保留在组件示例和单元测试中。本文说明已经存在的联调方式，不把规划接口当作已可调用。

- 当前 Cookie Web 接口只覆盖下表中的会话和用户管理。角色、授权、Platform 租户与设置虽有管理 API，现有通用接口使用 Bearer；须先与 Prism-Arch 确认浏览器接口及跨服务代理契约，不能只增加同源转发就假定 Cookie 可访问。
- 当前 Web 会话公布其已使用的身份管理权限，不是全平台有效权限目录。新增页面和动作先扩展后端权限视图并保持兼容，不由前端角色名推导授权。
- `arch` 配置只选择真实会话，**不会自动替换任务、日程、分析、工作台指标或 Host 通知的演示数据**。去 Mock 的迁移与未接入入口控制见[联合工作包](./development-plan.md#下一阶段先交付什么)；在这些工作完成前，当前产物不应当作为全业务真实接入版本发布。
- 后端通用 Swagger 不包含当前 Web Controller；新增 Web 能力需同时提供明确的请求、响应、权限、防伪和错误契约，并记录真实 HTTP 验收。

## 本地联调

1. 在 Prism-Arch 仓库配置并初始化专用开发库。Auth 迁移器通过 `ConnectionStrings__Default` 连接数据库，通过 `PRISM_SEED_Identity__Password` 初始化管理员。密码只需传给迁移器进程。Auth Host 和迁移器必须使用同一连接和 `Database__Schema`，当前 Auth 配置为 `auth`。数据库、证书和种子选项见 Prism-Arch 的 `docs/guides/认证权限与多租户接入.md`。
2. 从 Prism-Arch 仓库启动 `dotnet run --project modules/Auth/host/Prism.Arch.Auth.HttpApi.Host`。本机默认入口为 `http://127.0.0.1:5180`，建议使用 .NET 10.0.16 或更新的 10.0 补丁。
3. 在前端仓库运行 `pnpm install --frozen-lockfile` 和 `pnpm dev:arch`，打开 <http://localhost:3100/>。如果 Auth 使用其他本机端口，在启动前设置 `PRISM_ARCH_AUTH_TARGET` 为 Auth 的完整源地址。该变量仅供 Vite 代理读取。
4. 用开发库中的真实账号登录。管理员可以从首页进入「系统管理 → 用户管理」。新建普通账号后，退出管理员会话，再用新账号登录。普通账号可进入首页，访问 `/system/users` 会提示无权。

只联调平台页面时，构建共享 Vite 配置后设置 `VITE_SESSION_MODE=arch`，运行 `pnpm --filter prism-host run dev` 即可，不必启动业务子应用。

### 同源代理与权限

| 调用 | 方法和路径 | 会话要求 |
| --- | --- | --- |
| 获取防伪令牌 | `GET /account/antiforgery` | 登录前可调用，登录后重新获取与当前账号匹配的令牌 |
| 登录 | `POST /account/login` | 设置身份 Cookie，防伪令牌放入 `X-CSRF-TOKEN` |
| 当前账号 | `GET /api/arch/web/session` | 由 Auth 校验 Cookie、身份状态和当前权限 |
| 用户列表 | `GET /api/arch/web/users?skip=0&take=20` | 当前租户内的 `Arch.Identity.Manage` |
| 创建用户 | `POST /api/arch/web/users` | 当前租户内的 `Arch.Identity.Manage` 和防伪令牌 |
| 编辑用户和启停 | `PUT /api/arch/web/users/{id}` | 当前租户内的 `Arch.Identity.Manage`、防伪令牌和原始表单快照 |
| 退出 | `POST /account/logout` | 当前账号的 Cookie 和防伪令牌 |

前端将 `Arch.Identity.Manage` 映射为 `prism-system:users` 页面权限。迁入 Host 后保留这一稳定标识，既有深链、收藏、最近访问及标签继续有效；它不再代表远程子应用。内置目录与微应用发现分离，撤权时同步移除入口与路由，微应用离线不影响内置用户页。Auth 在每次读取和写入时执行真实授权。

生产构建为宿主设置 `VITE_SESSION_MODE=arch`，无需 `VITE_SYSTEM_ENTRY` 或额外的系统管理静态产物。HTTPS 主站应将上表中的 `/account` 三个端点和 `/api/arch/web/` 转发到 Auth，并让 Auth 按可信代理部署配置识别 HTTPS。`/system/users` 回退到宿主的 `index.html`。使用部署预览验证代理状态、Cookie、刷新恢复和退出。

`pnpm dev` 仍可启动完全独立的演示模式，这是待迁移的现状，不是后续业务数据方案。工作台、任务、数据看板和 Host 通知尚有演示数据。用户管理仅在连接 Prism-Arch 的 Host 中启用，不提供独立站点。

编辑表单涉及用户名、电子邮件和启用状态。服务端比较打开表单时的快照，发生冲突时返回 `409`，列表重新读取后可打开新表单继续操作。浏览器管理入口禁止停用当前登录账号。

## 浏览器验收

### 既有本地验证记录

以下为用户管理迁入 Host 时留存的验证记录，本轮联合开发规划未重新执行这些验收。当时使用专用 SQL Server LocalDB 测试库和真实 Auth Host，通过浏览器验证用户管理，不使用 Mock 响应：

- 创建返回 `201`，编辑返回 `204`；按同一用户 ID 查询 `auth.Arch_Users`，确认修改已持久化。字段校验失败保留表单输入。
- 两个标签页编辑同一账号时，旧快照提交返回 `409`，显示冲突提示并保留草稿，数据库中的新值未被覆盖。
- 普通账号可登录并进入首页，但没有用户管理入口；直接访问用户页显示无权，用户读写接口均返回 `403`。
- 停用返回 `204`，该账号既有会话及再次登录均返回 `401`；重新启用后可再次登录。当前登录账号的停用开关不可操作。
- 退出返回 `204`，随后读取会话返回 `401`。服务端会话失效后，在用户页发起读取会显示过期提示并进入登录页，回跳目标保留 `/system/users` 的查询串与锚点。
- 管理员 Cookie 缺少防伪令牌的写入请求返回 `400`。
- 四个业务子应用均未启动时，用户页仍能读取和管理账号；搜索可定位该页，深链刷新正常，微应用挂载点为空且没有请求 3105。工具栏和标签的局部刷新只重新读取当前页，不重载整个 Host。
- 英文、浅色主题和 390px 窄屏下，列表与编辑弹窗可用，文档无横向溢出。

相关自动化回归共 `54` 项通过；迁移代码的 ESLint、Stylelint，以及 Host 和四个业务子应用的类型检查与生产构建通过。这是本地集成验证结果，不等同于全仓测试或生产部署验收。

### 部署环境复验

部署环境需使用测试账号复验上述流程，并检查 HTTPS、反向代理、Cookie、深链回退和退出。分别刷新页面，按用户 ID 核对部署数据库的值。不要以本地 Vite 代理验证替代生产代理验收。
