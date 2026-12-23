# Prism Web 前端开发任务清单

**从第一张未勾选的任务卡开始，一次完成一张。** 已完成 19/25，第五至第七阶段均已通过[本地验收](./development-plan.md#第七阶段本地验收)，下一项为 [F8-01 CI 可复现与失败取证](#f8-01-ci-可复现与失败取证)。按现有[阶段计划](./development-plan.md#当前阶段)的顺序推进。保留演示登录、静态样本和现有会话适配器。暂不对接 Prism-Arch，不新增服务接口、数据库依赖或生产演示入口，不执行 WEB-00 至 WEB-07。

| 顺序 | 任务 | 交付结果 |
| --- | --- | --- |
| 1 | [第五阶段 F5-01 至 F5-06](#第五阶段) · P0 | 复核六组高频交互，先把异常路径写进回归测试 |
| 2 | [第六阶段 F6-01 至 F6-05](#第六阶段) · P1 | 明确六个共享包的职责，验证组件和模板依赖的公共能力 |
| 3 | [第七阶段 F7-01 至 F7-08](#第七阶段) · P1 | 每次交付一个能独立打开、也能在宿主使用的企业页面模板 |
| 4 | [第八阶段 F8-01 至 F8-06](#第八阶段) · P1 | 让质量检查可复现，完成单应用发布、回滚和依赖升级演练 |

## 起点与工作方式

2026-12-23 按工作区文档和代码整理。前四阶段及第五阶段首批已有[本地验收记录](./development-plan.md#第四阶段与第五阶段首批本地验收)。诊断、双语检索、目录、全屏、独立预览和 Input 四个场景进入回归范围。起点为 6 组、37 个公开页面，其中 35 个组件详情共 128 个示例。第七阶段新增 8 个模板后为 7 组、45 页，原详情及示例数量不变。

| 证据 | 本次核对结果 | 后续使用方式 |
| --- | --- | --- |
| 单元与 SSR | 按根脚本的测试路径复跑，155/155 通过 | 新增用例后按实际数量记录，不固定总数 |
| 产物 | 对现有构建运行 `pnpm check:dist` 通过，工作台、分析、任务、组件库分别注册 4、2、2、37 页 | 改动后重新构建再验，避免读到旧文件 |
| 浏览器 | 上轮演示 54/54、生产性能 11/11 通过。本次仅核对用例列表，分别为 54、11 项 | 阶段收尾重新执行两套测试。上轮 444 组布局检查不能代替截图比对 |

1. 开始前检查工作区和上次[完成记录](#完成记录)，先复现或补测试。下面列出的风险来自代码阅读，逐条核实。已有实现满足要求时，补齐缺失的断言或记录已有证据，避免重复改造。
2. 完成任务卡中的交付和定向验证，更新受影响的使用文档。每张卡只有一个勾选框，满足验收条件后改成 `[x]`，在文末追加证据。每阶段最后一项还须通过[阶段验收](#阶段验收)。
3. 遇到阻塞时保留未勾选状态，记录复现步骤、失败命令、影响和恢复条件。下次先复测该项。若发现工作必须依赖真实服务，将该部分移入[联合开发备忘](./development-plan.md#保留的联合开发计划)，继续完成可独立验证的前端部分。

可直接复制下面的指令，每次只替换任务编号。

> 读取 apps/docs/frontend-tasks.md 和上次完成记录，只执行 F5-02。先核对已有实现和测试，再完成该项开发、定向验证和相关文档。满足验收条件后勾选并追加证据，说明下一项编号。保留演示模式，暂不对接 Prism-Arch。

### 开发与定向验证

在仓库根目录使用 Node.js ≥ 20.18.1、pnpm 9.15.9。首次安装运行 `pnpm install --frozen-lockfile`。手工复核时在一个终端运行 `pnpm dev`，服务就绪后在另一个终端运行 `pnpm check:dev`。从[独立 Select](http://localhost:3104/select)和[宿主 Select](http://localhost:3100/library/select)开始，宿主使用演示管理员。无法启动时先看[开发环境排障](./deployment.md#开发环境排障)。

以下命令以 Windows PowerShell 为例。浏览器测试会启动自己的服务，无需预先执行 `pnpm dev`。本机有 Edge 时可使用下面的环境变量，其他环境见[浏览器配置](../../README.md#测试构建与预览)。

```powershell
$env:PRISM_E2E_BROWSER = 'msedge'

# 首次单独进行类型检查前，先构建共享 Vite 配置
pnpm --filter @setting/vite run build
pnpm --filter prism-library exec vue-tsc --noEmit

# F5-01 的浏览器回归，后续按卡片替换文件名
pnpm test:e2e:demo library.spec.ts query.spec.ts

# F5-02 的单元测试示例，后续可传入多个测试文件路径
pnpm exec tsx --test packages/ui/tests/form.test.ts
```

下文的 `*.spec.ts` 均在 [tests/e2e](../../tests/e2e/) 下，用 `pnpm test:e2e:demo` 加文件名执行。`*.test.ts` 使用上面的 `tsx --test` 命令加仓库相对路径。新增测试放入现有发现范围。演示测试排除真实用户管理联调，日常验收用 `test:e2e:demo`。

### 页面通用验收

- 沿用[组件架构](./component-architecture.md#交互和验收底线)和[代码规范](./development.md#公共命名与方法注释规范)。基础控件直接使用 Ant Design Vue 4，布局使用 Tailwind CSS 4 和现有主题，组合能力从公共入口导入。同步中英文说明、示例源码及受影响的 API 表。新增组件按现有规范提供 3–5 个示例并检查五种强调色。
- 每项页面改动都在宿主和独立站验证主流程，至少覆盖中文浅色 14px、英文深色 18px、桌面和 390px 窄屏。检查键盘操作、焦点可见、长文案换行、错误提示和恢复入口。表格可在自身容器内滚动，整页不得横向溢出。
- 组件详情另测[全屏和独立预览](./component-architecture.md#查看示例与源码)。全屏保留原实例和草稿，独立预览从初始状态开始。切页、停用缓存、关闭标签后检查残留弹层、定时器与迟到写入。每项至少覆盖一个关键失败或边界场景的自动化回归。

## 第五阶段

按 Select、Form、DataGrid、Tree、Modal/Drawer、DatePicker 顺序复核。先在现有示例内解决问题，确认公共组件也会出现相同行为后再修改共享实现。

### F5-01 Select 时段切换与缓存恢复

**起点**　修复前，[会议室示例](../prism-library/src/examples/demos/select-loading-demo.vue)切页时没有清理 1.2 秒定时器。先选上午的一号会议室，切到下午场，加载结束前从站内导航进入标签页 `/tag`。停留 1.5 秒后，已脱离文档的缓存节点仍从「查询空闲会议室…」变为「14:00–15:00」。

**开发**　为快速切换、缓存停用和卸载补测试。停用时取消未完成操作，恢复时仅重启被打断的最新查询。区分查询中和无匹配，切换时段清掉旧选择。复核[配送费用](../prism-library/src/examples/demos/select-delivery-demo.vue)和[成员选择](../prism-library/src/examples/demos/select-members-demo.vue)。

- [x] **验收**　快速切换后只出现最终时段的房间，下午场只有二号、三号。离开后无迟到回写，返回无永久加载或重复请求。零费用与清空有区别，键盘不能选禁用项。首字输入、粘贴、输入法与逐层 Esc 回归通过。运行 `library.spec.ts`、`query.spec.ts`。

### F5-02 Form 联动选项与校验

**起点**　在[交付方式](../prism-library/src/examples/demos/form-linked-demo.vue)选上海，打开「下次加载失败」，华东切华南，加载中和失败后分别尝试打开城市并提交。对照[字段契约](./forms-and-controls.md#字段与校验契约)与[字段视图](../../packages/ui/src/form/view/prism-form-item.vue)。

**开发**　明确旧值展示与可选范围。保留原值供核对，禁用过时选项及无效提交。仅用最近一次成功返回的选项判断是否清空失效城市。覆盖快速切换、重试、关闭现场交付时的取消和[首错定位](../prism-library/src/examples/demos/form-validation-demo.vue)。

- [x] **验收**　失败保留输入，重试一次只加载一次，成功后华南只能选深圳或广州。隐藏字段不阻塞提交，旧响应不能覆盖新值。键盘提交定位到首个可见错误。运行 [form.test.ts](../../packages/ui/tests/form.test.ts)、`query.spec.ts`、`navigation.spec.ts`，补联动浏览器用例。

### F5-03 DataGrid 编辑保护与查询恢复

**起点**　在[编辑表格](../prism-library/src/examples/demos/data-grid-edit-demo.vue)改一格后直接切模式。当前按模式重新挂载，检查未保存改动是否丢失。对照[编辑与提交](./data-grid.md#编辑与提交)。

**开发**　有改动时提供「继续编辑」和「放弃并切换」，保存过程中防止重复提交或切换。同步[场景说明](../prism-library/src/examples/grid-scenarios.ts)。在[远程表格](../prism-library/src/examples/demos/data-grid-remote-demo.vue)验证失败重试使用原查询，表格与汇总来自同一响应。

- [x] **验收**　取消切换保留草稿和焦点，确认放弃才重置。保存失败可更正重试，旧响应不覆盖当前页。运行 [grid-changes.test.ts](../../packages/ui/tests/grid-changes.test.ts)、[grid-query.test.ts](../../packages/ui/tests/grid-query.test.ts)、`navigation.spec.ts`、`standalone.spec.ts`，保留虚拟表格定位和选中。

### F5-04 Tree 搜索、展开和路径

**起点**　[树搜索](../prism-library/src/examples/demos/tree-search-demo.vue)在结果改变时重设展开键。手动折叠南区仓，选择东区仓的包装区，依次搜索 `Packing`、无匹配词、清空。

**开发**　进入搜索时保存展开状态，清空后恢复。按完整路径区分同名叶子，保留暂时隐藏的选择。检查[懒加载](../prism-library/src/examples/demos/tree-lazy-demo.vue)的重复展开、失败重试和停用取消。

- [x] **验收**　父项命中保留子树，子项命中保留祖先。搜索不触发懒加载，清空后原选择和展开状态一致。中英文、键盘和空结果可操作。运行 [hierarchy.test.ts](../../packages/ui/tests/hierarchy.test.ts)、`tree.spec.ts`。

### F5-05 Modal 与 Drawer 的关闭保护

**起点**　在全屏中分别打开[对话框](../prism-library/src/examples/demos/dialog-guard-demo.vue)和[抽屉](../prism-library/src/examples/demos/drawer-guard-demo.vue)，编辑后尝试取消按钮、关闭图标、遮罩、Esc。

**开发**　让允许关闭的入口共用草稿保护。沿用[弹层焦点逻辑](../../packages/ui/src/foundation/overlay.ts)，核对二次确认、继续编辑、确认放弃、切页停用及返回。补窄屏长文案与操作区检查。

- [x] **验收**　一次 Esc 只处理最上层，继续编辑恢复原输入和焦点，放弃后重新打开无旧草稿。正常关闭回到触发按钮，切页无蒙层、滚动锁或跨页抢焦点。运行 `navigation.spec.ts`、`library.spec.ts`。

### F5-06 DatePicker 跨日与范围边界

**起点**　[预约示例](../prism-library/src/examples/demos/date-picker-booking-demo.vue)在初始化时计算首尾日期。固定浏览器本地时间到午夜前，选当天，跨日后重开面板，再测缓存返回。

**开发**　打开或重新激活时按本地日历刷新可预约范围。已选日期过期时清空并提示。复核[关联日期](../prism-library/src/examples/demos/date-picker-linked-demo.vue)和[周范围](../prism-library/src/examples/demos/date-picker-week-demo.vue)，覆盖月末、闰日、取消及清空。

- [x] **验收**　首日为今天，末日为今天加 13 天，两端可选，范围外禁用。关联日期允许同日，早于起日的结束日被清理，取消不提交半个范围。运行 [calendar.test.ts](../../packages/utils/tests/calendar.test.ts)、`standalone.spec.ts`、`library.spec.ts`，完成第五阶段验收。

## 第六阶段

先复用现有能力。每次改公共入口都写清使用方、输入输出、错误和资源释放约定，补包级测试。仅在多个实际使用方需要同一规则时提取公共实现，单页逻辑保留在页面目录。后续模板出现第二个使用方时，在对应任务内完成提取并回填[公共包说明](../../packages/packages.md)。

### F6-01 公共能力清单与 utils

**开发**　按[模块边界](./architecture.md#模块边界)在公共包说明中补一张表，逐一记录 `utils`、`ui`、`request`、`auth`、`micro`、`domain` 的公共入口、使用文件、已有测试、缺口和对应任务号。检查双语搜索、选项过滤、空值和日期运算。将[远程表格](../prism-library/src/examples/demos/data-grid-remote-demo.vue)中重复的可取消等待与 `@prism/mock` 的 `mockDelay` 对齐，模拟延迟只在演示层使用。

- [x] **验收**　六个包各有可定位的实际使用方和测试。搜索 `0` 同时命中数字和字符串键并保留各自类型，禁用状态不变。查询条件保留 `false` 并区分空值。模拟等待可取消且不残留监听。运行 [options.test.ts](../../packages/utils/tests/options.test.ts)、[calendar.test.ts](../../packages/utils/tests/calendar.test.ts)、`standalone.spec.ts`、`pnpm lint:layout`。

### F6-02 UI 查询、分页和树筛选

**开发**　从[表单查询](../prism-library/src/examples/demos/paged-query-demo.vue)、[跨页选择](../prism-library/src/examples/demos/paged-query-selection-demo.vue)与[未知总数](../prism-library/src/examples/demos/paged-query-last-demo.vue)核对 [usePagedQuery](../../packages/ui/src/foundation/paged-query.ts) 和 `applyGridFilters` 的分工。写清 F7-02、F7-03 的查询和换源规则。将 F5-04 的树筛选行为加入 [hierarchy](../../packages/ui/src/foundation/hierarchy.ts) 的复用评估，F7-03 出现第二个使用方时再提取。

- [x] **验收**　修改草稿不发请求，一次提交只查一次。筛选变化回首页，换源清旧选择。只有 `hasMore` 时不编造总数或末页。树筛选不修改原节点和完整路径。运行 [grid-query.test.ts](../../packages/ui/tests/grid-query.test.ts)、[remote-options.test.ts](../../packages/ui/tests/remote-options.test.ts)、[hierarchy.test.ts](../../packages/ui/tests/hierarchy.test.ts)、`query.spec.ts`。

### F6-03 request 与 auth 的会话切换

**开发**　用可控传输层和会话替身串起[请求实现](../../packages/request/src/index.ts)与[会话测试](../../packages/auth/tests/session.test.ts)。模拟请求发出后退出、切换身份、旧响应迟到、传输或响应体读取超时，记录哪些操作由请求层取消、哪些由会话或调用方丢弃。沿用现有错误类型。

- [x] **验收**　同键读取只采纳最新结果，不同键互不影响。旧身份的结果和权限不会进入新会话。超时、主动取消与业务失败可区分，写入结果未知时发送次数仍为 1。运行 [request.test.ts](../../packages/request/tests/request.test.ts)、[session.test.ts](../../packages/auth/tests/session.test.ts)、`pnpm typecheck:session`。所有替身在测试内注入。

### F6-04 micro 路由、缓存与释放

**开发**　对照[统一路由](./routing-design.md)、[路由桥](../../packages/micro/src/router.ts)和[页面缓存](../../packages/micro/src/page-outlet.vue)，为后续模板补可复用的路由测试。覆盖非根部署路径、同页查询参数和片段、前进后退、标签刷新、重复销毁、切换应用期间的迟到响应。

- [x] **验收**　独立站和宿主定位同一页面，导航只新增预期的历史项。相同视图下不同页面 ID 不串草稿，重复销毁无异常，卸载后旧订阅和异步写入为零。运行[工作台路由](../prism-workbench/tests/router.test.ts)、[宿主发现](../prism-host/tests/discovery.test.ts)、`workspace.spec.ts` 和 `pnpm test:performance -g "生产工作区连续切换"`。

### F6-05 domain 统计口径

**开发**　以[分析页指标模型](../prism-analytics/src/features/traffic/model.ts)和[流量领域模型](../../packages/domain/src/traffic.ts)为基准，给 `dailyReport`、`comparePeriods` 补一组手算可核对的样本，明确金额单位、日期范围、分母为零和历史不足时的输出。为 F7-08 标出可共享的纯计算。日期补齐、翻译和图表配置留在应用层。

- [x] **验收**　第一天 10 次访问、2 单、100 元，第二天 90 次访问、3 单、300 元。两天合计下单率为 5%，客单价为 80 元。零基线返回 `null`，历史不足两个完整周期时保留 `RangeError` 约定。`domain` 无应用、UI 或其他 `@prism/*` 依赖。运行[分析测试](../prism-analytics/tests/analytics.test.ts)、`pnpm lint:layout` 和 `pnpm test`，完成第六阶段验收。

## 第七阶段

**模板组织方式**　各模板单独注册并懒加载，命名及双端入口见[企业页面模板](./component-architecture.md#企业页面模板)。

- 在[组件库目录](../prism-library/src/catalog.ts)新增 `templates` 分组和独立页面列表，合并进 `library.pages`。每个页面放在 `apps/prism-library/src/pages/<id>/index.vue`，在[路由表](../prism-library/src/router/index.ts)逐页懒加载。保留默认入口 `controls`。模板不进入 `examples`，保持[组件详情校验](../prism-library/tests/router.test.ts)和[独立预览范围](../prism-library/src/app.vue)。
- 示例数据只存在本页面实例内，标明演示用途并提供还原样本操作。异步流程使用可控延迟和可重复的失败开关，演示加载、空数据、错误与恢复。只读切换只影响样本，不改真实身份、授权或其他页面数据。
- 每张卡都要通过[页面通用验收](#页面通用验收)，在 `tests/e2e/templates.spec.ts` 追加主流程与失败恢复用例，执行 `pnpm test:e2e:demo templates.spec.ts` 和 `pnpm exec tsx --test apps/prism-library/tests/router.test.ts`。验证独立 `/<id>`、宿主 `/library/<id>`、双语检索、直接刷新、前进后退、跨页缓存隔离。沿用[宿主访问规则](../prism-host/src/modules/access.ts)，演示管理员可访问，受限身份不能通过深链绕过权限。

### F7-01 增删改查 · template-crud

**开发**　先建模板分组和共用路由测试，再从[表格内表单](../prism-library/src/examples/demos/form-grid-demo.vue)组合列表、新增、编辑、删除确认和只读查看。使用稳定记录键。补充[组件库说明](./component-architecture.md)中的模板入口及样本恢复方法。

- [x] **验收**　首个页面可从两端进入和检索。校验失败及模拟保存失败保留草稿，重试只新增一条。取消删除无变化，删除末页唯一记录回到有效页，全部删除可从空状态新建。只读模式无法修改，重置后恢复原始样本。

### F7-02 高级查询 · template-query

**开发**　复用 F6-02 与[查询示例](../prism-library/src/examples/demos/paged-query-demo.vue)。组合关键词、日期区间、金额和布尔条件。分离草稿与已提交条件，支持展开收起、查询、重置、分页、排序和跨页选择。

- [x] **验收**　输入条件后直接翻页仍用上次提交值，提交时保留 `0` 和 `false`。条件变化清空旧选择，同条件翻页保留选择。失败重试使用原条件和原页。重置回首页且只加载一次，无结果可清空条件。

### F7-03 左树右表 · template-tree-grid

**开发**　复用[树搜索](../prism-library/src/examples/demos/tree-search-demo.vue)，按 F6-02 将相同筛选逻辑提到 UI 包。节点完整路径进入表格查询条件，确保[加载逻辑](../../packages/ui/src/grid/view/data.ts)能检测到换源。窄屏改用可收起的树，表格显示当前路径。

- [x] **验收**　东区仓与南区仓的同名包装区有不同结果。先选 A 再选 B，让 A 最后返回，仍只显示 B。切换节点重置页码、勾选和展开行，搜索树不丢失当前路径。窄屏可切节点并回到表格。

### F7-04 主从表 · template-master-detail

**开发**　参考[分组与详情示例](../prism-library/src/examples/demos/data-grid-group-demo.vue)，使用 `#detail` 按父记录键加载明细。给每行独立的加载、失败、重试和取消状态，遵守[主从与虚拟滚动约束](./data-grid.md#分组主从与虚拟滚动)。

- [x] **验收**　同时展开两行，结果逆序返回仍各归其位。同一行在途请求去重，收起取消，失败仅重试该行。切页后旧结果不写入新页。详情模式关闭虚拟滚动，明细为空时保留主行信息。

### F7-05 分步表单 · template-wizard

**开发**　组合[交接步骤](../prism-library/src/examples/demos/steps-handover-demo.vue)与[校验示例](../prism-library/src/examples/demos/form-validation-demo.vue)。页面统一持有草稿，依次填写基本信息、交付设置、确认摘要。下一步只校验当前步骤，最终提交复核全部有效字段，包括已卸载步骤。

- [x] **验收**　错误阻止前进并定位字段，后退不丢输入。修改前置条件后隐藏字段不误提交。最终校验失败回到对应步骤，模拟保存失败可重试，连续点击只产生一份成功记录。

### F7-06 详情与记录 · template-history

**开发**　复用[详情核对](../prism-library/src/examples/demos/descriptions-review-demo.vue)和[审计时间线](../prism-library/src/examples/demos/timeline-audit-demo.vue)。提供记录切换、基础资料、变更前后对照、按操作类型和时间过滤。

- [x] **验收**　零值、否和缺失值分别显示。时间顺序稳定，筛选无结果可恢复，确无历史时保留详情。快速切换记录时标题、内容和时间线始终对应同一记录，失败后可单独重试。

### F7-07 权限树 · template-permissions

**开发**　组合[独立勾选](../prism-library/src/examples/demos/tree-independent-demo.vue)、[联动选择](../prism-library/src/examples/demos/tree-check-demo.vue)和[路径键](../prism-library/src/examples/demos/tree-keys-demo.vue)。按样本角色维护原值和草稿，保存前预览新增与移除项。

- [x] **验收**　同名节点按路径区分，搜索隐藏、禁用或未加载的已有项不会被误删。半选父项不作为完整授权提交。取消恢复原值，失败保留差异。切换样本角色或保存后宿主菜单、会话和实际权限不变。

### F7-08 仪表盘 · template-dashboard

**开发**　用 F6-05 的样本和指标规则生成摘要卡、趋势图、明细表和周期对比。确认与分析页相同的纯计算后从 [domain 入口](../../packages/domain/src/index.ts)共享，双方复用同一组测试，禁止跨应用导入源码。

- [x] **验收**　同一时段的指标、图和明细可手算对齐。空样本、零基线、历史不足和刷新失败分别提示。窄屏仍能读到数值。运行分析回归和模板回归，核对清单增量为 8 页、1 组。若无其他增减，应为 45 页、7 组，原 35 个详情和 128 个示例仍可访问。完成第七阶段验收。

## 第八阶段

从已存在的 CI 和生产回归继续。下面提出的新增检查、参数和预算须随对应任务实现，不能提前记为已通过。发布和升级仅在隔离的本地环境演练，不推送、不部署、不切换线上资源。

### F8-01 CI 可复现与失败取证

**开发**　核对[现有工作流](../../.github/workflows/frontend.yml)与[演示回归配置](../../settings/e2e/playwright.config.ts)。从干净副本按 CI 的 Node 24、锁文件、Chromium 顺序验证。确认源码、配置、测试、工作流及锁文件都纳入版本管理。保留 PR 与 main 的 `pnpm check` 和演示回归，补失败步骤、用例名、报告及有限期保留的诊断文件。

- [ ] **验收**　全新安装不借用本地 dist 或环境私有配置即可完成。用临时失败断言证明会返回非零退出码且能定位用例，移除断言后恢复。报告不含会话凭据或真实用户数据。分别记录本地复现与远端执行状态，未触发远端时写明未运行。

### F8-02 布局检查与视觉回归

**开发**　将[上轮布局抽查](./development-plan.md#第四阶段与第五阶段首批本地验收)变成自动化脚本，按清单枚举页面，覆盖 1440、1200、1199、900、390、320px，分别使用宿主中文浅色 14px 和独立英文深色 18px。另给六组重点交互、八个模板各选择稳定的代表状态做截图比对。固定浏览器版本、字体、时区、时间、数据和动画设置，在工作流中保留差异图。

- [ ] **验收**　检查数量等于页面数 × 6 × 2，45 页时为 540 组。检查文档越界、未捕获错误、全屏示例打开与关闭。截图单独统计，覆盖五种主题色的重点状态。连续两次运行稳定，临时制造按钮遮挡时检测失败。写明基线审阅和更新步骤，禁止失败时自动改基线。

### F8-03 首屏产物与性能预算

**开发**　区分[HTML 直接引用](../prism-host/tests/check-dist.ts)和[浏览器实际加载](../../tests/e2e/production.perf.ts)两种统计。上轮 `/button` 首屏 JS 从 21 个降至 19 个，gzip 从 307526 增至 316897 字节。先定位增量，再用同一环境重测，分别记录各应用首屏、模板首开和交互增量的文件数、原始字节与 gzip。将审核后的数值上限写入配置并接入独立性能检查。

- [ ] **验收**　超出配置的测试样本会失败，并输出路由、指标、实测值、上限和差值。普通按钮页不提前加载表格实现、XLSX、模拟数据或示例源码，展开源码仅增加对应资源。执行 `pnpm check:dist`、`pnpm test:performance`，保留[既有性能预算](./development-plan.md#性能预算)，记录任何预算调整的原因。

### F8-04 工作区依赖边界

**开发**　从[目录检查](../../settings/lint/layout.mjs)与[ESLint 配置](../../settings/lint/eslint.ts)列出现有规则。补未覆盖的静态导入、动态导入、再导出、未声明工作区依赖、越过包公共入口、跨应用源码引用和循环依赖检查。按现有约定保留演示、测试及合法子路径的使用范围。

- [ ] **验收**　每条新增规则至少有一个允许和一个拒绝样本，错误指出源文件、依赖目标和修复方向。合法公共入口及模板样本通过，`domain` 引用 UI 和应用互引被拒绝。运行 `pnpm lint:layout`、`pnpm lint:eslint` 与规则测试，在 CI 中复现。

### F8-05 单应用构建、发布与回滚演练

**开发**　按[部署指南](./deployment.md#构建与发布)先选 Library。在隔离目录只构建共享 Vite 配置和目标应用。给当前读取全套产物的 [check-dist](../prism-host/tests/check-dist.ts) 增加单目标校验方式，保留全量默认行为。记录构建标识、资源根路径、清单及入口版本，区分注册协议版本和发布版本。

- [ ] **验收**　没有其他应用 dist 时单目标仍可验。核对 HTML、注册入口、CSS、异步 JS、深链回退和跨域资源。用本地静态服务和固定版本宿主演练 A → B → A，旧标签仍可加载旧分包，回滚后刷新恢复 A，其他应用不变。将命令、故障注入、结果及回滚顺序写入[验收清单](./deployment.md#验收清单)。

### F8-06 依赖升级与兼容性演练

**开发**　在开发文档补运行环境、Vue 与组件库、Vite 与 Qiankun、测试工具的版本兼容表。以隔离副本中的一组依赖演练版本变更、锁文件差异检查、失败回退和重新安装。核对[生产构建处理](../../settings/vite/tests/production.ts)与[挂载探针](../../tests/e2e/mount-probe.ts)仍能命中目标，避免测试因未采样而误通过。

- [ ] **验收**　保留演练前后版本、受影响应用、依赖差异、验证结果和回退证据。恢复原清单与锁文件后可冻结安装。回到当前版本执行全套阶段验收，补齐发布检查和剩余风险记录。实际依赖升级和线上发布另行安排。

## 阶段验收

在根目录依次运行以下命令。三个任务都会构建共享配置，逐个执行并记录退出状态。`pnpm check` 覆盖格式、Lint、类型、单元与 SSR、五应用构建和产物校验。两套浏览器回归单独执行，生产性能测试使用[隔离构建与受控响应](./deployment.md#生产性能回归)。

```powershell
pnpm check
pnpm test:e2e:demo
pnpm test:performance
```

| 阶段 | 除命令通过外还要交付的证据 |
| --- | --- |
| 5 | 六组交互各有边界用例及双端验证结果，原有全屏、独立预览与输入法行为保持正常 |
| 6 | 六包使用方与契约对照表，新增公共能力的使用位置、单测和文档，未提取项说明理由 |
| 7 | 八条独立地址和宿主深链、注册页数变化、模板主流程与失败恢复结果、受限身份验证 |
| 8 | 可复现的 CI 步骤、视觉差异样本、产物预算、依赖规则样本、单应用回滚及版本演练记录 |

对照[生产性能验收](./development-plan.md#生产性能验收)记录运行环境和变化。1 万行 × 12 列、每页 50 行，预热 5 次后测 30 次，查询 P95 ≤ 200 ms。5 万行虚拟表格在 600px 数据视口、40px 行高、上下各预渲染 5 行时，DOM 数据行最多 26。跨应用切换 20 次后挂载与卸载配对，旧订阅、计时器、迟到写入和存活旧根均为零。若失败，记录失败场景与复测结果，再结束阶段。

## 完成记录

完成一项追加一行，复测时引用原编号。证据可填仓库内测试路径、报告位置或可复现步骤。阶段通过后同步[阶段进度](./development-plan.md#当前阶段)，保留上轮验收数据作为对照。

| 日期 | 任务 | 结果与改动文件 | 实际命令、通过数及双端证据 | 遗留问题或阻塞与恢复条件 | 下一项 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-23 | [F5-01](#f5-01-select-时段切换与缓存恢复) | [会议室](../prism-library/src/examples/demos/select-loading-demo.vue)复用 `useRemoteOptions` 和 `mockDelay`，换时段清空选择与候选，区分查询和无匹配。五个 Select 示例处理输入法选词；[格式搜索](../prism-library/src/examples/demos/select-search-demo.vue)长词换行，[全屏预览](../prism-library/src/examples/example-scenario.vue)移除导致下拉错位的缩放。同步 [API](../prism-library/src/examples/api.ts)、[场景](../prism-library/src/examples/scenarios.ts)、[控件用法](./forms-and-controls.md#选择器与日期弹层)和[预览说明](./component-architecture.md#查看示例与源码)。 | Edge `pnpm test:e2e:demo library.spec.ts query.spec.ts` **18/18**。[回归](../../tests/e2e/library.spec.ts)验证连续切换 3 次仅完成 1 次，停用和关闭标签后旧回调执行 0 次，返回仅重启 1 次，已完成不重查；零运费、禁用项、首键、模拟粘贴与组词、分层 Esc 通过。宿主和独立站各测中文浅色 14px/1440px、英文深色 18px/390px，全屏保留选择，独立预览从上午开始；390px 双语内联及全屏 8 组长词无横向溢出。另用 `pnpm exec playwright test` 定向复核宿主预览及虚拟表格 **2/2**，`pnpm exec tsx --test apps/prism-library/tests/router.test.ts packages/ui/tests/remote-options.test.ts` **7/7**，类型与定向 Lint、格式检查通过。 | 无；仅用本地演示数据 | [F5-02](#f5-02-form-联动选项与校验) |
| 2026-12-23 | [F5-02](#f5-02-form-联动选项与校验) | [联动表单](../prism-library/src/examples/demos/form-linked-demo.vue)加载中或失败时仍显示旧城市，但不允许选择或提交；仅最近一次成功的列表能清除失效值。 | `pnpm check` 的[表单单测](../../packages/ui/tests/form.test.ts)覆盖过期响应及重试去重。`pnpm test:e2e:demo` 的[联动回归](../../tests/e2e/query.spec.ts)确认上海旧值、两种错误提示和阻止提交；重试后焦点落在必填城市，只能选深圳或广州，隐藏城市不阻塞提交。[双端验证](../../tests/e2e/library.spec.ts)覆盖交付确认及预览状态。 | 无；仅用本地演示数据 | [F5-03](#f5-03-datagrid-编辑保护与查询恢复) |
| 2026-12-23 | [F5-03](#f5-03-datagrid-编辑保护与查询恢复) | [库存表](../prism-library/src/examples/demos/data-grid-edit-demo.vue)用只读 `hasDraft`、`isSaving` 保护模式切换；[远程运单](../prism-library/src/examples/demos/data-grid-remote-demo.vue)失败后重试原查询，同步恢复行和汇总。 | `pnpm check` 的[草稿单测](../../packages/ui/tests/grid-changes.test.ts)及[查询单测](../../packages/ui/tests/grid-query.test.ts)通过。Edge [库存回归](../../tests/e2e/navigation.spec.ts)确认保留及放弃草稿、保存失败修正、保存中防重复提交和切换；[运单回归](../../tests/e2e/query.spec.ts)确认失败不显示旧汇总，重试第二页出现 `AWB-83425`、本页包裹数 `59`。[双端模式切换](../../tests/e2e/library.spec.ts)与[虚拟定位及选中](../../tests/e2e/standalone.spec.ts)通过。 | 无；保存与查询均为本地演示 | [F5-04](#f5-04-tree-搜索展开和路径) |
| 2026-12-23 | [F5-04](#f5-04-tree-搜索展开和路径) | [树搜索](../prism-library/src/examples/demos/tree-search-demo.vue)分开保存搜索与常态展开键，按完整路径保留暂时隐藏的选择；父项匹配保留子树，子项匹配保留祖先。 | `pnpm check` 的[树单测](../../packages/ui/tests/hierarchy.test.ts)和 Edge [树回归](../../tests/e2e/tree.spec.ts)通过，同名包装区不串选，空结果清空后恢复折叠及原路径。懒加载取消不报错，缓存停用后重发一次，成功分支重开不再请求。[双端验证](../../tests/e2e/library.spec.ts)覆盖双语搜索和键盘选择。 | 无 | [F5-05](#f5-05-modal-与-drawer-的关闭保护) |
| 2026-12-23 | [F5-05](#f5-05-modal-与-drawer-的关闭保护) | [便签](../prism-library/src/examples/demos/dialog-guard-demo.vue)和[备注](../prism-library/src/examples/demos/drawer-guard-demo.vue)统一处理关闭按钮、关闭图标、遮罩和 Esc。[嵌套弹窗](../prism-library/src/examples/demos/dialog-nested-demo.vue)修复外层入场抢焦及重开首焦点失效。 | 首轮完整演示 **68/69**，失败为内层 Esc 后未回到「了解详情」。修复后 Edge `pnpm test:e2e:demo navigation.spec.ts library.spec.ts --grep '嵌套\|全屏 dialog\|全屏 drawer\|库存切换' --repeat-each 3` **15/15**，最终完整演示 **69/69**。验证 Tab 循环、逐层 Esc 和重开回焦、继续编辑保留输入、放弃清空、切页释放遮罩和滚动锁；[双端](../../tests/e2e/library.spec.ts)通过草稿弹层窄屏检查。 | 回焦问题已修复，复测通过 | [F5-06](#f5-06-datepicker-跨日与范围边界) |
| 2026-12-23 | [F5-06](#f5-06-datepicker-跨日与范围边界) | [预约](../prism-library/src/examples/demos/date-picker-booking-demo.vue)在重开或恢复缓存时刷新本地 14 天窗口并提示失效值；[周报](../prism-library/src/examples/demos/date-picker-week-demo.vue)将临时起日与已提交区间分开。 | `pnpm check` 的[本地日期单测](../../packages/utils/tests/calendar.test.ts)通过。Edge [跨日与双端回归](../../tests/e2e/library.spec.ts)确认闰日午夜后 `2028-02-29` 至 `2028-03-13` 两端可用，越界禁用或清空；[独立站回归](../../tests/e2e/standalone.spec.ts)确认同日往返、失效返程清空、周报半选取消、完整提交、清空及窄屏和横屏。三条[阶段验收命令](./development-plan.md#第五阶段第二批本地验收)均退出 0。 | 无；生产性能预算通过 | [F6-01](#f6-01-公共能力清单与-utils) |
| 2026-12-23 | [F6-01](#f6-01-公共能力清单与-utils) | [共享包能力清单](../../packages/packages.md#共享包能力清单)记录六个包的入口、调用方、测试及后续任务。[远程运单](../prism-library/src/examples/demos/data-grid-remote-demo.vue)已复用 `mockDelay`，保留实现，补齐[取消清理测试](../../packages/mock/tests/controls.test.ts)。 | 定向 `pnpm exec tsx --test` **44/44**：通用工具、选项、公历、网格查询、Mock、request、auth、工作台路由和分析。确认两种 `0` 保持原键类型，禁用项不变，`false`、`0`、空串和空值各自匹配，取消及完成均无残留监听。Edge `pnpm test:e2e:demo standalone.spec.ts query.spec.ts` **13/13**，含宿主双语窄屏选项及独立站日期、运单重试。`pnpm lint:layout`、定向 ESLint、格式及 utils 与组件库类型检查通过。 | 无；未改运行时入口，不对接 Prism-Arch | [F6-02](#f6-02-ui-查询分页和树筛选) |
| 2026-12-23 | [F6-02](#f6-02-ui-查询分页和树筛选) | [跨页选择](../prism-library/src/examples/demos/paged-query-selection-demo.vue)切换有重叠行键的数据源时清空选择、返回首页。[查询规则](./data-grid.md#查询表单与未知总数)区分筛选快照与未知总数分页，[树搜索](./forms-and-controls.md#受控树与懒加载)保留原节点和完整路径，不提取单页逻辑。 | `pnpm exec tsx --test` 定向网格、远程选项和树 **22/22**；Edge `pnpm test:e2e:demo query.spec.ts tree.spec.ts` **9/9**。草稿期间翻到第 3 页仍使用旧条件，提交和重置各只新增 1 次读取，归档复用 ID 不串选；只用 `hasMore` 翻页，失败重试第 2 页、末页禁用下一页；清除树检索后原子节点及两条包装区路径均可用。 | 无；树筛选待 F7-03 有第二个消费者再提取 | [F6-03](#f6-03-request-与-auth-的会话切换) |
| 2026-12-23 | [F6-03](#f6-03-request-与-auth-的会话切换) | [会话串联测试](../../packages/auth/tests/session.test.ts)区分取消传输与丢弃结果；[请求测试](../../packages/request/tests/request.test.ts)验证业务错误正文超时后不重发。记录[取消责任](./parallel-b-request-auth.md#请求与会话的取消责任)，保留错误类型和运行时接口。 | `pnpm exec tsx --test` 定向 request/auth **17/17**；`pnpm typecheck:session` 及定向 Lint、格式检查通过。同键读替换旧请求、不同键互不影响；换账号后旧成功及 401 不改变新身份和权限；422 正文超时报告 `timeout`，写入只发送 1 次。 | 无；仅注入测试替身，未调用 Prism-Arch | [F6-04](#f6-04-micro-路由缓存与释放) |
| 2026-12-23 | [F6-04](#f6-04-micro-路由缓存与释放) | [路由工厂](../../packages/micro/src/router.ts)只释放一次宿主订阅与历史监听；[路由设计](./routing-design.md#标签与页面缓存)记录页面 ID、同页参数与刷新边界。 | 工作台、宿主发现和组件库路由单测 **14/14**：非根基址仅附加一次，查询与片段的 push、replace、后退和前进按顺序确认。Edge `pnpm test:e2e:demo workspace.spec.ts` **15/15**：两次跳转仅新增 2 条历史，刷新输入页保留原深链和文本域草稿。`pnpm test:performance -g '生产工作区连续切换'` **1/1**：20 次挂卸配对，20 个迟到结果取消，旧订阅、计时器、回写和旧根均为 0。 | 无；非根基址用内存历史验证，真实浏览器验证宿主深链与缓存 | [F6-05](#f6-05-domain-统计口径) |
| 2026-12-23 | [F6-05](#f6-05-domain-统计口径) | [分析模型回归](../prism-analytics/tests/analytics.test.ts)复用两天的手算样本；[统计说明](../prism-analytics/README.md)明确金额、日期和零分母，[公共包说明](../../packages/packages.md#统计口径与模板复用)标记 F7-08 可复用的纯计算。 | 分析单测 **7/7**：合计 100 次访问、5 单、400 元，下单率 **5%**、客单价 **80 元**；零基线返回 `null`，不足两个完整周期抛出 `RangeError`。`pnpm lint:layout` 通过，领域包无应用、UI 或其他 `@prism/*` 源码依赖。[阶段验收](./development-plan.md#第六阶段本地验收)的工程检查 **162/162**、Edge 演示 **71/71**、生产性能 **11/11** 均通过。 | 无；纯计算等 F7-08 有第二个调用方再提取，日期补齐和展示留在应用层 | [F7-01](#f7-01-增删改查--template-crud) |
| 2026-12-23 | [F7-01](#f7-01-增删改查--template-crud) | [增删改查](../prism-library/src/pages/template-crud/index.vue)组合本地商品、稳定记录键、只读查看及样本还原；[PrismForm](../../packages/ui/src/form/view/prism-form.vue)调整错误摘要位置，避免清错时提交按钮移动。 | Edge [增删改查回归](../../tests/e2e/templates.spec.ts#L238)确认缺价聚焦、填 `0` 后单击即提交、保存失败保留草稿、重试仅新增一条。支持编辑、只读查看、取消删除、末页删除回退以及空表新建。双端入口及检索通过。 | 无；只写本地样本 | [F7-02](#f7-02-高级查询--template-query) |
| 2026-12-23 | [F7-02](#f7-02-高级查询--template-query) | [高级查询](../prism-library/src/pages/template-query/index.vue)分离草稿和已提交条件，一次更新条件与页码。 | Edge [查询回归](../../tests/e2e/templates.spec.ts#L317)确认只改草稿仍按旧条件翻页并保留选择，提交后清选择，分别用 `PO-107`、`PO-110` 验证 `0`、`false` 真实参与过滤。排序后重试第 2 页，重置回首页只读一次，无结果可恢复；双端通过。 | 无 | [F7-03](#f7-03-左树右表--template-tree-grid) |
| 2026-12-23 | [F7-03](#f7-03-左树右表--template-tree-grid) | [左树右表](../prism-library/src/pages/template-tree-grid/index.vue)用完整路径换源，组件示例与模板复用 [useTreeSearch](../../packages/ui/src/foundation/hierarchy.ts)。 | [树单测](../../packages/ui/tests/hierarchy.test.ts)和 Edge [换源回归](../../tests/e2e/templates.spec.ts#L372)通过。东区晚到不覆盖南区结果，搜索保留路径，换源恢复第 1 页并清勾选、详情；390px 选中后收起树并聚焦路径，双端通过。 | 无 | [F7-04](#f7-04-主从表--template-master-detail) |
| 2026-12-23 | [F7-04](#f7-04-主从表--template-master-detail) | [主从表](../prism-library/src/pages/template-master-detail/index.vue)按父键独立管理在途请求和已完成明细。 | Edge [主从回归](../../tests/e2e/templates.spec.ts#L409)确认两行逆序返回各归其位，已完成分支重开不重查，单行失败可重试；收起和切页取消，空明细保留主行，详情模式不启用虚拟滚动。双端通过。 | 无 | [F7-05](#f7-05-分步表单--template-wizard) |
| 2026-12-23 | [F7-05](#f7-05-分步表单--template-wizard) | [分步表单](../prism-library/src/pages/template-wizard/index.vue)保存一份草稿，最终复核前序已卸载字段。 | Edge [向导回归](../../tests/e2e/templates.spec.ts#L454)确认逐步校验和回退保值，配送 21 件在复核时回到数量字段并聚焦；改为自提不提交原地址，失败保草稿、重试双击只保存一份。双端通过。 | 无；交付单不持久化 | [F7-06](#f7-06-详情与记录--template-history) |
| 2026-12-23 | [F7-06](#f7-06-详情与记录--template-history) | [详情与记录](../prism-library/src/pages/template-history/index.vue)同步资料与记录键，独立加载、筛选和重试历史。 | Edge [记录回归](../../tests/e2e/templates.spec.ts#L495)确认 `0`、否、未填写有区别；乱序记录正确排序，操作和时间过滤可清除，空历史保留详情。快速切换不串记录，历史可单独重试；双端通过。 | 无 | [F7-07](#f7-07-权限树--template-permissions) |
| 2026-12-23 | [F7-07](#f7-07-权限树--template-permissions) | [权限树](../prism-library/src/pages/template-permissions/index.vue)按样本角色和节点路径保存差异，失败的懒加载分支可显式重试。 | Edge [权限回归](../../tests/e2e/templates.spec.ts#L527)确认隐藏、禁用和未加载的权限保留，半选父项不进入保存，取消恢复、失败保差异、归档分支可重试。两种宿主配置下切换及保存样本角色不改变演示身份或导航。受限身份全部 8 条深链被拒，组件库入口请求 **0** 次，原任务页仍可用。 | 无；未写真实权限 | [F7-08](#f7-08-仪表盘--template-dashboard) |
| 2026-12-23 | [F7-08](#f7-08-仪表盘--template-dashboard) | [仪表盘](../prism-library/src/pages/template-dashboard/index.vue)和分析页共享 [domain 纯计算](../../packages/domain/src/traffic.ts)，展示摘要、趋势、明细和周期对比。 | [分析单测](../prism-analytics/tests/analytics.test.ts)及 Edge [仪表盘回归](../../tests/e2e/templates.spec.ts#L581)核对 100 次访问、5 单、400 元、5% 下单率和 80 元客单价；空样本、零基线、历史不足、刷新失败及窄屏通过。路由 **3/3**、模板专项 **15/15**；[阶段验收](./development-plan.md#第七阶段本地验收)工程 **164/164**、全量演示 **86/86**、生产性能 **11/11**，清单 45 页、7 组，原 35 个详情和 128 个示例保留。 | 无；仅本地验证，未对接 Prism-Arch | [F8-01](#f8-01-ci-可复现与失败取证) |
