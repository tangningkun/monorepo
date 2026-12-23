# Prism Web 主应用（`prism-host`）

`prism-host` 是 Qiankun 宿主，负责登录、平台用户管理、应用发现、页面导航和子应用挂载。在仓库根目录按 [快速开始](../../README.md) 启动，再访问 <http://localhost:3100/>。

共享 Vite 配置构建完成后，可在仓库根目录执行 `pnpm --filter prism-host run dev` 单独启动宿主。只要目标子应用可访问，就不需要同时启动其他子应用。

- [Host 首页](./src/pages/home/index.vue)位于 `/`，提供工作空间概览、常用快捷入口、应用与页面目录、最近访问及使用指南，所有入口只展示在线且有权访问的页面。
- [用户管理](./src/pages/users/index.vue)是 Host 原生页，`arch` 模式下位于 `/system/users`，支持真实列表、创建、编辑和启停。它与登录页共用宿主会话，通过 `session.run()` 读取和写入，不需要系统管理子应用或 3105 服务。
- [来源表](./src/modules/manifest.ts)配置可信入口与导航策略，[运行时发现](./src/modules/discovery.ts)读取各自的 `prism.manifest.json`。[授权目录](./src/modules/access.ts)决定首页目录、菜单、搜索、标签、路由和挂载目标。
- [宿主会话](./src/session/index.ts) 在首次导航时恢复当前用户。匿名用户进入 `/login`，恢复失败可重试；登录后无权访问的页面不挂载，可返回有权限的首页或退出。切回浏览器标签页时刷新身份和权限。
- 受保护请求返回 403 时提示无权操作，保留会话。401 过期时保留回跳地址，主动退出则直接回到登录页。过期和退出都会清除本标签页的任务、通知、锁屏、标签和页面缓存，保留主题、语言及时区。
- [主入口](./src/main.ts)在挂载前应用主题，并给[通知 Store](./src/stores/notifications.ts)注入读写方法。通知仍是演示数据，不代表已接入远程服务。登录页和顶部工具栏都能切换明暗与五种主题色，嵌入应用继承当前样式。
- [Qiankun 集成](./src/runtime/qiankun.ts)注入通信接口。[宿主布局](./src/app.vue)保留挂载容器，[路由视图](./src/components/micro-container.vue)处理子应用的加载、离线和失败状态。

增删模块见[接入指南](../docs/development.md)，变更生产入口见[部署说明](../docs/deployment.md)。会话和授权场景的验证结果见[任务 B 验收记录](../docs/parallel-b-request-auth.md#前端验收记录)。

## 首页工作空间

- 欢迎区显示当前账号、日期、时间和所选时区，可继续访问最近的可用页面，或打开全局搜索。概览统计来自真实的在线授权目录，不使用模拟业务指标。
- 应用视图展示简介和默认入口；「页面」操作切换到该应用的页面目录。页面视图每页展示 8 项，支持按应用筛选，以及中英文标题、应用简介、分组和路径的多关键词搜索。`Ctrl/Cmd + K` 仍打开全局页面搜索；若快捷键被 IDE 或浏览器拦截，可点击顶部或欢迎区的「搜索页面」按钮。
- 点击应用或页面旁的收藏按钮，可添加常用快捷入口；再次点击取消。收藏与标签页固定是独立功能，不会自动打开或固定标签。
- [首页缓存](./src/router/home.ts)按当前浏览器标签页的 `sessionStorage` 保存收藏与最多 5 项最近访问。同账号刷新或恢复会话时保留，退出、过期或切换账号时清除；清空最近访问不会移除收藏。收藏读写失败会明确提示，不显示虚假的成功状态。
- 收藏只保存页面标识。应用离线或权限撤销时，相应快捷入口暂时隐藏，恢复可访问后重新出现；不会根据缓存中的旧地址绕过授权。最近访问同样只解析当前可用页面。
- 页面支持中英文、明暗主题和窄屏布局；工作空间小贴士可通过键盘展开，日期与顶部时区偏好同步。

## 认证模式

- [开发配置](./.env.development) 显式启用 `VITE_SESSION_MODE=mock`。[开发身份](./src/session/demo.ts) 仅在开发模式加载。点击「一键填入」后保留密码，使用 `admin` 访问全部演示页并操作任务，或将用户名改为 `reader`（仅查看任务列表）、`guest`（无页面权限）。切换前先退出。
- `VITE_SESSION_MODE=arch` 使用 Prism-Arch 同源 Cookie、防伪令牌和真实权限。拥有 `Arch.Identity.Manage` 的账号可打开用户管理，兼容保留页面键 `prism-system:users`，既有收藏、最近访问和标签不用迁移。[内置目录](./src/modules/native.ts)独立于远程发现；只有 `kind: 'micro'` 的目标进入 Qiankun，Host 页不显示独立入口或挂载状态。标签刷新与工具栏刷新只重建当前 Host 页，不刷新整个工作空间。步骤见[接入指南](../docs/prism-arch-integration.md)。
- [生产配置](./.env.production) 默认使用 `VITE_SESSION_MODE=http`，构建时另需 `VITE_API_BASE_URL`、`VITE_SESSION_SIGN_IN`、`VITE_SESSION_CURRENT` 和 `VITE_SESSION_SIGN_OUT`。配置缺失或无效时显示中英文诊断，不提供演示登录，见[会话配置](../docs/deployment.md#宿主会话配置)。

## 体验登录交互

打开 [登录页](http://localhost:3100/login)，移动指针或点按[插画](./src/pages/login/login-artwork.vue)和角色打招呼。输入用户名时，角色会探身跟读。聚焦密码框或显示密码时，角色会遮眼。系统开启「减少动态效果」时会停用指针跟随和循环动画。

- 点击「一键填入」后可直接按回车登录。提交时会检查空字段并聚焦第一处错误，输入密码时会提示大写锁定状态。
- 「记住用户名」默认关闭。勾选并成功登录后，浏览器会将用户名保存在 `localStorage` 的 `prism:login-username` 中，退出后仍保留。取消勾选会立即删除该项。应用不会保存输入的密码。
- 从[工作台深层链接](http://localhost:3100/workbench/about?from=demo#info)进入时，有权访问的用户登录后应返回原地址，包括查询参数和锚点。目标离线时可在原地址重新检测。
