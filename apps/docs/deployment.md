# 部署、回滚与排障

[快速开始](../../README.md) · [架构与运行机制](./architecture.md) · [接入子应用](./development.md)

## 上线前先替换模拟数据

**开发认证和模拟业务数据是两件事。** 生产构建不启用[开发登录适配器](../prism-host/src/session/demo.ts)或独立开发身份，但仍包含指标、任务等[模拟业务数据](../../packages/mock/)。正式上线前须接入真实认证和业务服务，完成账号与权限联调。独立子应用不经过宿主路由；每个业务接口都必须由服务端校验权限，不能依赖隐藏菜单或停用模块。

## 端口与环境变量

应用从各自目录加载 Vite 环境文件。公共端口写在各自的 `.env`，开发、生产覆盖可写入 `.env.development`、`.env.production`，仅本机使用的覆盖写入 `.env.[mode].local`。CI 也可以按应用设置构建环境变量。`VITE_*` 可能写入浏览器产物，只放可公开的配置。

| 应用目录 | `VITE_PORT` | 主应用读取的入口变量 | 默认入口 / 子应用构建资源基址 |
| --- | --- | --- | --- |
| `prism-host` | `3100` | 不适用 | 主应用部署在站点根 `/` |
| `prism-workbench` | `3101` | `VITE_WORKBENCH_ENTRY` | `http://localhost:3101/` |
| `prism-analytics` | `3102` | `VITE_ANALYTICS_ENTRY` | `http://localhost:3102/` |
| `prism-tasks` | `3103` | `VITE_TASKS_ENTRY` | `http://localhost:3103/` |
| `prism-library` | `3104` | `VITE_LIBRARY_ENTRY` | `http://localhost:3104/` |

用户管理由 `prism-host` 内置提供，共用 3100 和 Host 产物，无需 3105 服务或系统管理入口变量。

`VITE_PORT` 必须为 1～65535 的整数，开发和预览均要求端口空闲，不会自动换端口。主应用的默认入口来自[清单](../prism-host/src/modules/manifest.ts)，**不会自动跟随子应用端口变化**。例如把工作台改到 `3201`，还需给主应用配置 `VITE_WORKBENCH_ENTRY=http://localhost:3201/`。

### 宿主会话配置

[宿主开发配置](../prism-host/.env.development)使用 `VITE_SESSION_MODE=mock`。部署 Prism-Arch 集成时使用 `VITE_SESSION_MODE=arch`，按[接入指南](./prism-arch-integration.md#同源代理与权限)配置 HTTPS 同源代理，`/system/users` 回退到 Host。下列变量适用于通用 `http` 适配器。生产模式即使误填 `mock` 也不加载演示身份。

| 变量 | 含义 |
| --- | --- |
| `VITE_SESSION_MODE` | `http` 使用可配置会话协议，`arch` 使用 Prism-Arch 的同源会话协议。 |
| `VITE_API_BASE_URL` | HTTP(S) 基础地址或相对宿主源的路径，例如 `/api`，不含用户信息、查询串和锚点。 |
| `VITE_SESSION_SIGN_IN` | 登录路径，暂用 POST JSON，字段 `username` 和 `password`。 |
| `VITE_SESSION_CURRENT` | 当前用户路径，暂用 GET，首次恢复及标签页重新可见时读取。 |
| `VITE_SESSION_SIGN_OUT` | 退出路径，暂用 POST。 |

三个路径均拼接在基础地址之后，不填完整 URL。缺项或[配置校验](../prism-host/src/session/configuration.ts)失败时，登录页显示中英文诊断，不显示登录表单，也不挂载业务应用。**仓库默认生产预览会显示该诊断。** 修改构建变量后须重新构建宿主。

[HTTP 适配器](../../packages/api/src/index.ts)暂用 `credentials: 'include'`，登录与当前用户响应按 `user: { id, displayName }`、`roles`、`permissions` 读取；当前用户也可返回 `null` 或空响应表示匿名。同源 `/api` 需单独转发到后端，不能回退到主站 HTML；跨域时须配置允许宿主源的凭据请求。真实路径、会话传递方式及字段映射仍需[与后端确认](./parallel-b-request-auth.md#真实接口接入前核对)。

### 改名版本的发布与回滚

[来源表](../prism-host/src/modules/manifest.ts)按**新变量非空值 → 旧变量非空值 → 本地默认入口**取值。工作台、看板、任务分别兼容 `VITE_SUB_DEMO01_ENTRY`、`VITE_SUB_DEMO02_ENTRY`、`VITE_SUB_DEMO03_ENTRY`，组件库没有旧变量。旧变量只能提供地址，不能让新主应用加载使用旧注册名或缺少注册文件的产物。

1. 将四个子应用发布到各自目录，保留旧入口与分包。确认各入口的注册名、JSON、`VITE_PUBLIC_BASE` 和真实资源目录一致，独立访问及跨域加载正常。
2. 修改 CI 中的目录、包过滤器和入口变量，用匹配的主应用构建联调后再切换主站。首次升级应协调宿主和四个子应用共五套产物。旧前缀和规范路径都要回退到主站 HTML，不要将旧前缀代理到子应用。
3. 验证[旧书签](./architecture.md#应用改名与旧链接)、登录回跳与前进后退；出现加载问题时将主站切回指向旧注册名和旧目录的版本。待旧主站缓存和打开的会话过渡完成，再清理旧产物及旧 CI 变量；保留需要继续兼容的 URL 映射。

## 生产地址示例

假设主站为 `https://portal.example.com/`，四个子应用部署在另一个站点的不同目录。以下域名和 Nginx 配置是部署示例，不是已上线的环境；请替换为实际地址后再构建，并在目标环境复验。

主应用 `apps/prism-host/.env.production`（会话路径仅演示拼接方式，并非已确认的后端接口）：

```dotenv
VITE_WORKBENCH_ENTRY=https://apps.example.com/workbench/
VITE_ANALYTICS_ENTRY=https://apps.example.com/metrics/
VITE_TASKS_ENTRY=https://apps.example.com/tasks/
VITE_LIBRARY_ENTRY=https://apps.example.com/library/
VITE_SESSION_MODE=http
VITE_API_BASE_URL=/api
VITE_SESSION_SIGN_IN=session/login
VITE_SESSION_CURRENT=session/current
VITE_SESSION_SIGN_OUT=session/logout
```

四个子应用各自配置一个 `VITE_PUBLIC_BASE`，不要给全工作区统一设置同一个值：

| 文件 | 内容 |
| --- | --- |
| `apps/prism-workbench/.env.production` | `VITE_PUBLIC_BASE=https://apps.example.com/workbench/` |
| `apps/prism-analytics/.env.production` | `VITE_PUBLIC_BASE=https://apps.example.com/metrics/` |
| `apps/prism-tasks/.env.production` | `VITE_PUBLIC_BASE=https://apps.example.com/tasks/` |
| `apps/prism-library/.env.production` | `VITE_PUBLIC_BASE=https://apps.example.com/library/` |

- 宿主 `entry` 指向入口 HTML 所在目录，宿主从该目录读取 `prism.manifest.json`。例如看板的发现地址为 `https://apps.example.com/metrics/prism.manifest.json`，宿主业务前缀仍为 `/analytics`，默认页面是 `/analytics/overview`。
- `VITE_PUBLIC_BASE` 决定子应用构建后的动态导入、CSS 与静态资源地址，使用完整的 HTTP(S) 目录 URL，通常与 `entry` 一致。多页子应用独立运行时还用其路径作为 Web History 基址。不要把宿主业务路由误当作资源地址。
- [共享构建配置](../../settings/vite/src/index.ts) 在开发时使用 `/` 和插件开发模式，构建、预览时使用子应用公开地址。插件将入口改成动态 `import()`，如果资源地址错误，HTML 即使返回 200，页面也可能加载失败。
- 环境值在构建时生效。只修改静态服务器上的 `.env` 或只重启预览服务，不会重写已生成的文件。

## 构建与发布

从干净工作区构建全部应用：

```powershell
pnpm install --frozen-lockfile
pnpm test
pnpm lint
pnpm format:check
pnpm build
```

本机验证默认配置时先停止 `pnpm dev`，再执行 `pnpm preview`，访问 <http://localhost:3100/>。预览直接使用已经构建好的地址；若产物使用线上域名，请用对应测试域名或按本机配置重新构建。Vite 预览服务器不用于线上托管。

只发布工作台时，在完成依赖安装后执行：

```powershell
pnpm --filter @setting/vite run build
pnpm --filter prism-workbench run build
```

1. 分别发布五个应用 `dist` **目录内的内容**，不要混用 `assets`。每个子应用必须一起发布 `index.html`、`prism.manifest.json` 和分包。优先原子切换版本目录；分步发布时先上传带哈希的资源，再切换 HTML，最后公开匹配的新注册文件。保留旧资源供已打开的页面加载。HTML 应重新验证缓存，带哈希资源可长期缓存，注册 JSON 不缓存。
2. 新增可信来源时先部署子应用，检查注册 JSON、独立页面、JS、CSS 和跨域响应，再构建并发布宿主。主应用单独构建使用 `pnpm --filter prism-host run build`，也需要已构建的共享 Vite 配置。
3. 来源和通信协议不变时，子应用可独立更新展示信息、分组和页面。宿主后续探测会增量同步，无需重新构建宿主。新增或改名的页面须同步用户的页面权限码。回滚时将 JSON、HTML 与资源一起切回已验证版本；变更注册名、入口、前缀、`order`、`pinned` 或 `enabled` 需重建并发布宿主，协议变化需保留兼容版本并协调两端回滚。
4. 下线时先在来源表中设置 `enabled: false` 并发布主应用，待旧主应用缓存失效后再撤下子应用。停用不会自动阻止独立访问，授权需由服务端保证。
5. 共享 UI 和图标随各应用分别打包。修改设计变量、组件或注册表后，重建并发布受影响的应用。新增菜单图标时，主应用和展示快捷入口的工作台都要更新。保留旧变量名和图标名，直到所有引用端完成升级。

## 注册文件与缓存

[共享 Vite 工厂](../../settings/vite/src/index.ts)根据子应用传给 `createViteConfig` 的注册对象生成静态 JSON，无需后端。开发中间件已提供响应头，生产静态站和 CDN 需要单独配置：

- 每个入口目录下的 `prism.manifest.json` 必须直接返回成功状态和 `Content-Type: application/json`，顶层 `version: 1`、`name` 与来源一致，目录符合[清单契约](./architecture.md#清单契约)。缺失时返回 404，不能回退到 HTML，即使返回 200 也会被判离线。
- 设置 `Cache-Control: no-store`，避免代理或 CDN 沿用旧注册内容。宿主立即并行探测，之后每 5 秒再探测，每轮 2.5 秒超时，请求也使用 `cache: 'no-store'`。
- 跨域时注册文件、入口 HTML、脚本、样式和其他资源都要允许宿主源访问。只在浏览器地址栏能打开 JSON，不代表宿主能跨域读取。可在宿主网络面板核对实际响应。
- **升级旧服务**：重新构建 `@setting/vite` 并重启旧开发服务，或停止旧进程后从根目录执行 `pnpm dev`。只刷新页面不会给旧服务增加端点。生产旧包需重新构建并发布含注册文件的 `dist`。

## 静态托管示例

以下为 Nginx `server` 内的片段。假设主应用内容在 `/srv/portal/`，四个子应用分别在 `/srv/apps/` 下的 `workbench/`、`metrics/`、`tasks/` 和 `library/`。域名、TLS、日志及其他业务路由由部署环境提供。

主站 `portal.example.com`（这里只展示静态文件配置；使用同源 `/api` 时须另配后端转发，不能让 API 请求落入 `/index.html` 回退）：

```nginx
root /srv/portal;
location /assets/ {
    try_files $uri =404;
}
location / {
    try_files $uri $uri/ /index.html;
}
```

子应用站点 `apps.example.com`：

```nginx
root /srv/apps;
add_header Access-Control-Allow-Origin "https://portal.example.com" always;

location ~ ^/(workbench|metrics|tasks|library)/prism\.manifest\.json$ {
    types { application/json json; }
    add_header Access-Control-Allow-Origin "https://portal.example.com" always;
    add_header Cache-Control "no-store" always;
    try_files $uri =404;
}
location ~ ^/(workbench|metrics|tasks|library)/assets/ {
    try_files $uri =404;
}
location /workbench/ {
    try_files $uri $uri/ /workbench/index.html;
}
location /metrics/ {
    try_files $uri $uri/ /metrics/index.html;
}
location /tasks/ {
    try_files $uri $uri/ /tasks/index.html;
}
location /library/ {
    try_files $uri $uri/ /library/index.html;
}
```

主站深链回退到**主站 HTML**；独立访问子应用深链回退到**该子应用 HTML**。注册文件和 JS/CSS 不存在应返回 404。启用正确的 MIME 配置。Nginx 的 `location` 自己设置 `add_header` 时默认不继承上层同类指令，所以 JSON 块重复声明跨域头。同源反向代理可省去跨域配置。HTTPS 站点应使用 HTTPS 入口与资源。

## 开发环境排障

1. 先确认根目录 `pnpm dev` 仍在运行。端口重复或被占用会在启动前中止；启动后[宿主插件](../prism-host/vite.config.ts)检查实际监听的 HTML 和启用来源的清单。冷启动只对不可达和超时入口短暂重试，失败只告警，不停止其他应用。
2. 在另一个终端执行 `pnpm check:dev`。该[只读命令](../prism-host/tests/check-dev.ts)使用开发配置，不启动或停止服务，任一入口失败返回 1。检查前需有 `@setting/vite` 构建产物（根开发命令会生成）。全部不可达先检查开发进程；只有一个失败则核对对应应用的 `VITE_PORT` 和宿主入口。HTTP 200 的 HTML 回退不是有效的注册 JSON，`version` 是注册协议版本而非应用发布版本。
3. 打开宿主工具栏「微应用诊断」（窄屏在「更多工具」中），对照当前账号可见的入口、协议、耗时、HTTP 与挂载状态。命令行通过不能证明浏览器跨域请求可用；清单在线但「未挂载」通常只是尚未打开。清单失败可原地「重新检测」；若清单在线但挂载失败，检查运行时、入口脚本、样式和跨域配置后再刷新。生产环境不提供该面板和开发排障文案。

## 常见故障

| 现象 | 优先检查 |
| --- | --- |
| 启动或构建中止 | Node 与 pnpm 版本，是否先构建 `@setting/vite`；检查端口、重复名称、重叠前缀、非法 URL。 |
| 认证未配置、没有登录表单 | 默认生产预览的预期行为。核对构建宿主时的[五项会话配置](#宿主会话配置)，修改后重新构建发布，不能用 `mock` 代替。 |
| 会话恢复失败 | 检查当前用户接口的路径、代理、响应格式和服务可用性。排除故障后在登录页重试；首次恢复返回 401 表示匿名。 |
| 模块在线但页面无权或操作不可用 | 核对当前用户返回的页面键、操作码与[授权规则](./routing-design.md#路由如何上线与撤销)。已登录时切回标签页会刷新权限。受保护请求 403 保留会话，401 要求重新登录。 |
| 模块未出现或提示离线 | 先查宿主是否启用了正确来源，再查入口目录下的 JSON：状态、耗时、MIME、HTML 回退、CORS、`version`、`name`、默认页及分组引用。旧开发服务需重建配置并重启。恢复后等下一轮或点「重新检测」。 |
| 修改后菜单不变 | 来源策略改动需重启开发宿主或重建发布宿主。改子应用标题或目录则检查该应用实际返回的 JSON 和 CDN 缓存；内容相同不会重建路由。 |
| 已在线但提示加载失败 | JSON 通过不代表 HTML 或分包可用。查看入口是否返回正确子应用 HTML、状态码和跨域响应头。修复后点「刷新重试」，也可先切换其他应用。 |
| 长时间加载或白屏 | 资源加载 10 秒提示并非探测超时，也不会取消加载。核对 `name` 与注册对象的名称，检查入口脚本是否执行、是否调用 `createMicroApp`、主容器 `#micro-container` 和子入口 `#app` 是否存在。 |
| 脚本从主站请求或返回 HTML | 查看子应用生成的 `dist/index.html` 中的 `import()` 和 CSS 地址。检查 `VITE_PUBLIC_BASE`、资源文件、MIME 类型与服务器回退规则，再重建该子应用。 |
| 刷新 404、后退丢前缀 | 分别检查两站的 HTML 回退和独立站部署基址。嵌入时用 Memory History 与[导航桥](./routing-design.md)，由宿主独占浏览器历史。 |
| 切换后重复响应或样式串扰 | 检查清理回调、history 监听、定时器、全局事件和弹层容器，使用模块根类名或局部样式。 |
| 主题或图标与预期不符 | 检查主应用根节点的 `data-prism-mode` 和 `--m-solid`、各应用使用的共享 UI 版本及图标注册名。独立端口不共享主站偏好。 |

## 生产性能回归

在根目录依次运行 `pnpm check`、`pnpm test:e2e:demo`、`pnpm test:performance`，浏览器准备见[运行说明](../../README.md#测试构建与预览)。最后一步由 [Playwright](../../settings/e2e/production.config.ts) 在 `127.0.0.1:5380–5384` 启动临时生产预览，端口占用时失败，不复用已有服务。使用支持 CDP 的 Chromium、Chrome 或 Edge。Host 的当前会话和退出接口只在浏览器测试上下文中返回受控响应，不启用开发身份，不连接 Prism-Arch。

- [构建辅助脚本](../../settings/vite/tests/production.ts)输出到 `.local/production`，只为验收生成 JS 模块分类索引和独立网格基准。发布仍使用各应用自己的 `dist`，不要发布测试目录。
- [生产用例](../../tests/e2e/production.perf.ts)核对实际请求的 JS 与触发时机。若分包异常，先核对请求来源和索引中的模块归属，区分语言词典与控件实现。逐文件 gzip 合计不是网络传输量。
- [切换探针](../../tests/e2e/mount-probe.ts)在测试页记录业务订阅、主题观察器、午夜计时器、迟到操作和已卸载根的弱引用。若退出后仍有残留，优先检查挂载作用域、弹层清理和动态加载闭包；不能只看全页堆大小。详见[预算和实测](./development-plan.md#生产性能验收)。

## 验收清单

- [ ] 根目录 `pnpm test` 通过；检查[注册表](../prism-host/tests/registry.test.ts)、[登录回跳及任务存储](../prism-host/tests/auth.test.ts)、[工作台路由](../prism-workbench/tests/router.test.ts)、[组件库路由](../prism-library/tests/router.test.ts)和[主题偏好](../../packages/ui/tests/theme.test.ts)。以下浏览器场景需另行验证。
- [ ] 检查生产产物不含开发身份和演示登录凭据。未配置认证时，切换中英文确认均显示未配置提示，没有登录表单、演示入口或业务应用挂载。以下宿主业务场景需配置可用会话服务，并使用具有相应权限的账号。
- [ ] 对照[身份与故障矩阵](./parallel-b-request-auth.md#本地验收矩阵)，验证恢复失败重试、只读列表、无权深链、无页面权限及撤权后卸载和标签清理。检查 403 保持会话、并发 401 只回跳一次、切换账号不残留前一账号数据。真实后端联调与受控响应验证分开记录。
- [ ] 从宿主检查四个来源的注册 JSON 和响应头。冷启动访问登录页、首页和内置页不下载 Qiankun 或业务入口；首次打开远端页面时才加载运行时。验证首次下载失败后刷新重试、加载期间切页不挂载旧目标。同一注册信息多轮探测后页面状态不重置；全部授权时导航顺序为工作台、数据看板、任务清单、组件库。
- [ ] 升级前保留已打开的页面，升级后首次打开语言、外观及有权访问的任务编辑弹窗，确认旧版异步分包仍可加载。核对各应用的 `vendor-vue`、`vendor-icons` 与异步资源来自各自的发布目录，不跨版本替换单个文件。
- [ ] 未登录时打开工作台深链，应先进入 `/login`，没有挂载子应用。验证表单提示、登录回跳（含查询参数和锚点）、刷新、退出与后退。退出后不能通过后退恢复已登录界面。
- [ ] 在 `/workbench/schedule` 新增任务、改期，在 `/tasks/board` 切换状态，刷新后返回工作台仍可看到变更。退出后重新登录恢复示例任务。
- [ ] 在 `/analytics/reports` 筛选日期并核对 CSV 与明细。分别刷新日程、看板和报表的独立深链，确认静态服务回退到对应应用的入口 HTML。
- [ ] 在生产预览中选深色和青绿，依次打开工作台、数据看板、任务清单并刷新。对比根节点与嵌入 `.m-card` 的计算样式：`--m-solid` 均为 `#008578`，卡片背景为 `rgb(26, 31, 43)`。切回浅色应变为白底，不清空任务输入框或重置统计范围。若只有嵌入卡片保持默认蓝色白底，检查子应用是否在 Qiankun 重写的 `:root` 上重设了主题变量。
- [ ] 从 `/app/mortal-sub-demo01/icons?from=nav#preview` 登录后定位到 `/library/icons?from=nav#preview`。验证 `/workbench/icons`、`/workbench/controls` 和更早的控件地址也按[迁移规则](./architecture.md#应用改名与旧链接)转换。旧看板、任务根地址经 `/analytics`、`/tasks` 分别进入 `/analytics/overview`、`/tasks/list`，每次只有一个子应用根节点；`/app/mortal-sub-demo010` 不应激活工作台。
- [ ] 点击顶部搜索按钮，输入 `controls` 后按 Enter，应只跳转一次，弹窗保持关闭且焦点回到搜索按钮。用 Ctrl / ⌘ + K 再次打开，确认方向键能切换结果、输入法选词时回车不会跳转、Escape 能关闭弹窗。
- [ ] 打开 `/library/icons`，搜索、分别筛选两种图标、预览并复制代码，确认无外部图标请求。
- [ ] 在嵌入与独立组件库按[页面目录](../prism-library/src/catalog.ts)检查全部页面（45 页，含 8 个企业模板和 35 个详情）。按[示例清单](../prism-library/src/examples/gallery.ts)核对原 128 个场景的预览、双语 API、展开及复制源码；按[模板入口](./component-architecture.md#企业页面模板)检查主流程、还原样本与受限身份。切换中英文、主题和字号；切页保留普通输入并关闭临时弹层，关闭或局部刷新只重置目标页。320px 大字号检查日期文字和分页，短屏横向检查双月面板及快捷操作。
- [ ] 直达 `select` 和 `data-grid`，确认选择器可按双语标签和键搜索；检查表格跨页选择、CSV、分组详情、编辑校验、远程失败重试和 5 万行定位。窄屏只有表格、API 和源码区域局部滚动。
- [ ] 独立打开四个子应用，确认主题工具栏、消息本地预览和看板日期切换正常。刷新独立站子目录下的深链，地址不重复拼接部署目录。生产独立运行且无权限来源时，任务列表、看板及工作台日程均无写入口，卡片不可拖动。仅在显式启用独立开发身份或获得实际授权时验证任务增删、改期、勾选与拖动。
- [ ] 从工作台卡片进入其他应用；工作台发送的通知出现在主应用。窄屏可访问导航，页面无整体横向溢出。
- [ ] 打开 `/workbench/about?tab=debug#info` 并刷新。依次进入任务清单 → 工作台 → 运行信息 → 主导航工作台，后退应回到完整前缀的运行信息页；继续后退、前进检查重新挂载。
- [ ] 停用第一项后刷新 Host 首页，确认地址仍为 `/`，目录去掉该来源。停用地址提供返回首页入口。分别检查全部停用、已授权应用离线和当前账号无页面权限，再恢复来源配置。
- [ ] 参照[工作区回归](../../tests/e2e/workspace.spec.ts)，在已挂载的任务深链打开编辑器，依次模拟清单断网、连续两轮超时、损坏的 JSON 和协议版本错误。确认旧弹窗、滚动锁和缓存释放，菜单、搜索、标签和工作台快捷入口同步撤下；无关工作台实例不重挂。恢复后不手动刷新，仍有权限时自动进入原地址，查询、锚点及历史长度不变。再单独模拟注册成功但脚本失败，确认显示加载错误。
- [ ] 在生产预览或测试站点重复导航，确认每个子应用的脚本、样式和懒加载分包从预期目录返回。
