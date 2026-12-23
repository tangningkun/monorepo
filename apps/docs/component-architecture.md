# Prism Web 组件架构：Ant Design Vue 与 Tailwind CSS

[现行主题与图标](./development.md#共享样式与主题) · [DataGrid](./data-grid.md) · [表单与基础组件](./forms-and-controls.md) · [开发计划](./development-plan.md)

**基础控件直接从 `ant-design-vue` 按需导入，不在 `@prism/ui` 包装或转发。** [配置式表单](./forms-and-controls.md)、[数据表格](./data-grid.md)、主题和图标等项目能力从 `@prism/ui` 导入。`prism-library` 仅展示示例和 API，不是业务运行依赖。

## 现有能力

组件交互使用 Ant Design Vue 4，布局、间距、响应式样式使用 Tailwind CSS 4。保留表格虚拟滚动、数据绑定、异步校验等业务逻辑。

[共享 Vite 配置](../../settings/vite/src/index.ts) 加载 Tailwind 插件，[工具类入口](../../packages/ui/src/styles/utilities.css) 扫描共享 UI 和各应用源码，不加载 Preflight，避免覆盖 Ant 组件和现有主题。使用完整类名，不在运行时拼接。主题变量与复杂状态保留在[共享样式](../../packages/ui/src/styles/index.scss)中。官方 `ConfigProvider` 配合 [useAntConfig](../../packages/ui/src/theme/use-ant-config.ts) 为主应用和子应用同步 Ant 语言、明暗模式、强调色和字号。

- [基础控件](./forms-and-controls.md#首批基础组件)使用 Ant Design Vue 原生属性、事件和插槽。
- [数据表格](./data-grid.md)：`PrismDataGrid`、`PrismDataGridColumn`、`createQuery`、`runGridQuery` 和[查询、编辑等类型](../../packages/ui/src/grid/core/types.ts)。列组件是表格的配置入口，不单独计作一个示例页。
- 主题、语言和公共视图：`PrismIcon`、`PrismModuleIcon`、`PrismBrandMark`、`PrismAppearance`、`PrismLanguageMenu`、`PrismThemeControls`、`PrismStandaloneBar`、`PrismUserAvatar` 等。
- [图标库](./development.md#共享图标库)：178 个离线图标，10 类业务语义、中英关键词和来源筛选，Vue / SVG 复制与 SVG 下载；`PrismIcon` 还支持项目内可信 SVG Vue 组件，旧名称保持兼容。

Vue 是 [peer dependency](../../packages/ui/package.json)，不在组件内创建新的 Vue 应用。[UI 源码](../../packages/ui/src/)按 `components`、`icons`、`locales`、`theme`、`styles` 组织，表单和表格各自分 `core` 与 `view`。通过 [UI 公开入口](../../packages/ui/src/index.ts)消费，不跨包访问内部实现，不另建第二套基础组件或主题。

### 延迟加载与交互反馈

[共享构建配置](../../settings/vite/src/index.ts)将 Vue、路由、Pinia、国际化及离线图标分别归入 `vendor-vue` 和 `vendor-icons`。它们随各应用独立发布，不在宿主和子应用间共享实例。Ant 仍随实际引用拆分，不能把所有控件打入同一个首屏依赖。

仅在弹层内容首次渲染时，[外观面板](../../packages/ui/src/theme/appearance.ts)、[语言菜单](../../packages/ui/src/locales/prism-language-menu.vue)和[任务截止日期](../prism-tasks/src/components/task-workspace.vue)通过 [defineAsyncView](../../packages/ui/src/foundation/async-view.ts) 加载。该方法沿用 Vue `defineAsyncComponent` 并统一双语加载和失败提示，不转发控件属性或事件。语言、日期仍直接使用 Ant 的 `Menu` 和 `DatePicker`，业务草稿由页面持有；失败提示不自动刷新或重开已关闭的弹层。

微应用内带异步样式的控件应在模块作用域定义 `import()` 加载函数，再交给 `defineAsyncView`，不要让首个 CSS 预加载监听器通过闭包保留页面实例。参考[任务编辑器](../prism-tasks/src/components/task-workspace.vue)和[生产切换回归](../../tests/e2e/production.perf.ts)。

### 与 Prism-Arch 联合建设

[UI-01–06](./development-plan.md#组件库增量清单)覆盖[详情反馈](../prism-library/src/examples/feedback-scenarios.ts)、[导航操作](../prism-library/src/examples/navigation-scenarios.ts)、[受控树与懒加载](./forms-and-controls.md#受控树与懒加载)、[远程选项与字段定位](./forms-and-controls.md#外部字段错误与远程选项)、[查询与分页](./data-grid.md#查询表单与未知总数)和[状态流程](../prism-library/src/examples/process-scenarios.ts)。基础交互沿用 Ant 官方组件，公共包只提取可复用的状态与计算。[Host 用户页](../prism-host/src/pages/users/index.vue)直接使用 Descriptions、Alert、Skeleton 及 `usePagedQuery`，展示当前行快照，不假设存在详情或搜索 API。权限树只表达交互，不代表实际授予权限。UI-07 仍依赖具体业务协议。

UI 包只接数据、状态及加载／保存回调；租户、权限定义、业务 DTO、接口地址和持久化仍由应用及 API 适配层负责。业务运行不使用 Mock，不意味着组件演示必须连接后端：静态示例和单元测试保留，明确区别于真实联合验收。图标继续使用离线白名单和稳定键，不默认加载完整图标集或在线服务；检索元数据与导出许可属于图库应用，不把双语搜索数据放进通用 UI 包。

### 在页面使用控件

工作区应用在 dependencies 声明 ant-design-vue 和 @prism/ui。主应用和微应用入口已提供国际化与主题配置，不要在页面重复注册。下面的选择器保留数字键 0，切换语言只改变标签：

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { Select as ASelect } from 'ant-design-vue';
import { useI18n } from '@prism/ui';

const { locale } = useI18n();
const category = ref<number>();
const options = computed(() => [
    { value: 0, label: locale.value === 'en' ? 'All' : '全部' },
    { value: 1, label: locale.value === 'en' ? 'Completed' : '已完成' },
]);
</script>

<template>
    <a-select v-model:value="category" :options="options" allow-clear :aria-label="locale === 'en' ? 'Status' : '状态'" />
</template>
```

### 查看示例与源码

启动方式见[快速开始](../../README.md#开发启动)。组件库有 **45 个公开页面、7 个分组**，包括[综合示例](http://localhost:3104/controls)（默认页）、[图标库](http://localhost:3104/icons)、35 个双语详情页和 8 个[企业页面模板](#企业页面模板)。分组只影响导航，不进入 URL。例如[独立表格](http://localhost:3104/data-grid)和[宿主表格](http://localhost:3100/library/data-grid)共用同一页。

[详情页](../prism-library/src/pages/example/index.vue)按[场景清单](../prism-library/src/examples/gallery.ts)提供快捷导航、使用说明、参数、事件、插槽、方法和类型。每页 3–5 个场景，共 128 个。[场景组件](../prism-library/src/examples/example-scenario.vue)通过两次 `import.meta.glob` 引用同一批 `./demos/*-demo.vue`。预览异步加载默认导出，展开或复制时才用 `?raw` 读取源码。剪贴板不可用时自动展开并选中代码。切换语言只更新演示和说明，不改变源码。

- **查找组件**：独立站按中英文标题、分组名或页面 ID 过滤，桌面输入后按 Enter 打开首个匹配项，窄屏在选择器中搜索。嵌入模式沿用宿主授权搜索 `Ctrl/⌘ + K`。
- **定位章节**：宽度 ≥1200px 时右侧目录随页面滚动，其他宽度在页首换行。目录按钮聚焦对应示例或 API，不改写历史。[章节追踪](../prism-library/src/pages/example/use-outline.ts)在页面停用时释放滚动监听和尺寸观察。
- **全屏预览**：通过 Vue Teleport 将当前实例移入 Ant Modal，保留输入、选项和草稿。全屏容器不使用缩放过渡，避免立即展开的下拉按缩放中的位置对齐而越出窄屏。Esc 优先收起已展开的选择器、日历或提示，下一次才退出预览并回焦触发器。输入法组词不退出，退出时不清空搜索框。缓存停用时关闭临时弹层。见[键盘与焦点回归](../../tests/e2e/library.spec.ts)。
- **独立预览**：例如[仅查看搜索示例](http://localhost:3104/input?preview=input-demo)。新标签页使用独立部署基址和初始数据，查询值只匹配当前页已登记的场景，不参与拼接导入路径。名称无效时提供返回链接。宿主深链中的 `preview` 不启用独立模式。

### 企业页面模板

在独立组件库搜索「企业页面模板」或 `Enterprise templates`。宿主演示管理员可从「组件库 → 企业页面模板」进入，也可用 `Ctrl/⌘ + K` 搜索中英文标题。

| 模板 | 独立站 | 宿主 |
| --- | --- | --- |
| 增删改查 | [独立入口](http://localhost:3104/template-crud) | [宿主入口](http://localhost:3100/library/template-crud) |
| 高级查询 | [独立入口](http://localhost:3104/template-query) | [宿主入口](http://localhost:3100/library/template-query) |
| 左树右表 | [独立入口](http://localhost:3104/template-tree-grid) | [宿主入口](http://localhost:3100/library/template-tree-grid) |
| 主从表 | [独立入口](http://localhost:3104/template-master-detail) | [宿主入口](http://localhost:3100/library/template-master-detail) |
| 分步表单 | [独立入口](http://localhost:3104/template-wizard) | [宿主入口](http://localhost:3100/library/template-wizard) |
| 详情与记录 | [独立入口](http://localhost:3104/template-history) | [宿主入口](http://localhost:3100/library/template-history) |
| 权限树 | [独立入口](http://localhost:3104/template-permissions) | [宿主入口](http://localhost:3100/library/template-permissions) |
| 仪表盘 | [独立入口](http://localhost:3104/template-dashboard) | [宿主入口](http://localhost:3100/library/template-dashboard) |

模板各自[按页懒加载](../prism-library/src/router/index.ts)，不加入详情页、示例源码索引和 `preview` 单场景入口。样本和草稿仅在各页面实例内：同应用切页保留已完成状态与普通输入，停用时关闭临时弹层并停止在途工作；刷新或销毁实例后从初始样本开始。页首「还原样本」仅重置当前模板。「下次操作失败」只影响本模板下一次开始的模拟读写，不修改实际会话、授权或其他页面。

### 复制文本

从 `@prism/ui` 导入 [useTextCopy](../../packages/ui/src/foundation/text-copy.ts)，在 `setup` 中为每个独立入口调用一次。用 `copy(text, onManual)` 复制已有文本，或传入异步函数按需取值。[三个示例](http://localhost:3104/copy-text)分别演示固定编号、可编辑备注和异步链接。

- 根据只读的 `status` 展示反馈。处理中为 `pending`，成功后为 `copied`，两秒后回到 `idle`。取值失败为 `failed`，可以重新取值。浏览器拒绝写入时为 `manual`，可选回调接收原文，页面负责选中或展示文本。
- 内容、格式或来源改变时调用 `reset()`。页面停用或卸载会自动清理提示和定时器。过期的取值结果不会发起写入，已交给浏览器的写入无法撤回，成功或失败都不会再更新原页面。

### 新增控件示例和 API

以现有 `input` 为例，新控件的**页面 ID、示例文件前缀和 API 键必须相同**。

1. 对照 Ant Design Vue 4 的官方接口编写示例，不额外创建基础控件，也不从共享包重新导出 Ant 组件。
2. 在 [catalog.ts](../prism-library/src/catalog.ts) 的 `examples` 中增加 `example(id, 中文名, 英文名, 组 ID, order, icon)`，如 `example('input', '输入框', 'Input', 'fields', 10, 'message')`。新分组先在 `groups` 声明唯一的 `id`、`title`、`titleEn`、`order` 和可选图标，再让页面引用。现有的 `library.pages` 已展开 `examples`，不要重复登记。
3. 在 [demos/](../prism-library/src/examples/demos/) 新建 `<id>-demo.vue`、`<id>-<scenario>-demo.vue`，每个组件交付 3–5 个不同场景，复杂组件提供 5 个。参考[基础输入](../prism-library/src/examples/demos/input-demo.vue)和[校验](../prism-library/src/examples/demos/input-validation-demo.vue)，从公共入口导入组件，用实际操作和结果展示数据绑定。提示和无障碍名称提供中英文，通用文案放入[示例词典](../prism-library/src/examples/messages.ts)。不要另存一份源码字符串。
   按能力组在 `<group>-scenarios.ts` 中登记 `file`（文件名去掉 `.vue`）、`title`、`titleEn`、`description`、`descriptionEn`。参考[基础场景](../prism-library/src/examples/scenarios.ts)、[表单场景](../prism-library/src/examples/form-scenarios.ts)、[表格场景](../prism-library/src/examples/grid-scenarios.ts)和[树形场景](../prism-library/src/examples/tree-scenarios.ts)。在 [gallery.ts](../prism-library/src/examples/gallery.ts) 按页面 ID 汇总，确保每个文件只登记一次。
4. 参考[查询 API](../prism-library/src/examples/query-api.ts)，从 [api-helpers.ts](../prism-library/src/examples/api-helpers.ts) 导入 `text`、`entry`、`Example`，按能力分组定义 `<group>-api.ts`，在 [api.ts](../prism-library/src/examples/api.ts) 的 `exampleApi` 汇总。`component` 填公开导出名，`usage` 用 `text(中文, 英文)`；`props`、`events`、`slots` 均为数组，没有则填 `[]`，按需增加 `methods` 和 `types`。每行用 `entry(名称, 类型或签名, 中文说明, 英文说明, 默认值?)`，默认值可传字符串或 `text(...)`。类型检查页面键完整性，路由测试核对场景文件与图标。
5. [本地路由](../prism-library/src/router/index.ts)把所有示例 ID 映射到同一详情视图，[应用入口](../prism-library/src/app.vue)通过 `PageOutlet` 传入 `id` 和本地化标题，按页面 ID 分别缓存。无需逐个添加详情路由或修改宿主；只有新增普通页面时才需要[补本地加载器](./development.md#页面和分组)。需要联合演示时再更新[综合示例](../prism-library/src/pages/controls/index.vue)。
6. 目录变化后检查 [注册 JSON](http://localhost:3104/prism.manifest.json) 和[路由测试](../prism-library/tests/router.test.ts)中的页面数量。验证两种模式的直达与刷新、菜单和搜索、切换示例后的状态、复制源码及双语 API；同时检查主题、键盘、窄屏和卸载清理。

## 分层与依赖

基础控件和表格将纯逻辑、Vue 交互与视图分开。表格使用独立的查询、草稿和字段校验引擎，不依赖表单实例，也不引入第三方表格运行时。当前内置 CSV，其他格式可在后续通过适配器接入。

```mermaid
flowchart TD
    A[主应用和独立子应用] --> P[公共入口与类型]
    P --> G[表格视图]
    P --> F[表单视图]
    A --> C[Ant Design Vue]
    G --> GE[表格查询、草稿、校验与 CSV]
    G --> C
    F --> C
    F --> FE[表单字段与校验]
    C --> U[主题、图标、焦点与弹层]
    A --> D[业务数据与导出适配器]
    D --> T[公共数据契约]
    GE --> T
```

`packages/ui` 内部目录按职责划分，不作为业务方的深层导入路径。

| 区域 | 职责 | 禁止依赖 |
| --- | --- | --- |
| [core/](../../packages/ui/src/core/) | 公共类型、数字约束、日期选择和层级交互；公历运算、通用检索放在[公共工具](../../packages/packages.md) | Vue、DOM、路由、存储 |
| [foundation/](../../packages/ui/src/foundation/) | 受控模型、层级加载、异步视图、分页协调与远程选项 | 业务接口、表单和表格 |
| [form/core/](../../packages/ui/src/form/core/)、[form/view/](../../packages/ui/src/form/view/) | 字段注册、依赖、校验；配置布局和自由插槽 | 表格引擎、应用状态 |
| [grid/core/](../../packages/ui/src/grid/core/)、[grid/view/](../../packages/ui/src/grid/view/) | 查询、布局、变更集、CSV；远程协调、选择、编辑器与虚拟窗口 | 核心层不能反向依赖视图或 DOM |
| `adapters/`（规划） | 可选导出格式及协议转换；重依赖用动态导入 | 全局注册、默认打包 XLSX、写死后端 URL |

应用提供 `load`、`save`、字典和权限；表格视图通过 `@prism/utils/download` 触发 CSV 下载。组件包不依赖 `@prism/mock`，也不读取登录信息。新业务不引入模拟数据；存量依赖见[数据源与验收边界](./architecture.md#数据源与验收边界)。应用通过公共入口按需导入组件和 `import type` 类型，组件库内部用相对路径指向具体实现，不反向导入公共入口。基础按钮直接从 Ant 导入，不经过表格或表单入口。

## 编写一个新组件的约定

脚本内的方法、常量、状态和模板引用遵循[Vue 内部命名规范](./development.md#vue-内部命名规范)。

| 项目 | 约定 |
| --- | --- |
| 命名 | 官方组件用 `Button as AButton` 等局部别名，模板写 `<a-button>`。仅项目业务组件使用 `Prism` 前缀。 |
| 属性 | TypeScript 使用 `camelCase`，模板使用 `kebab-case`。原生 `id`、`aria-*`、`name` 等落在实际交互元素上，而不是无关外壳。 |
| 双向绑定 | Ant 组件使用官方命名模型，如 `v-model:value`、`v-model:checked`、`v-model:open`。 |
| 事件 | `update:*` 只请求更新，`change` 表示用户确认的有效变化；初始赋值、外部回填和回显不再触发业务提交。模板监听如 `@open-change`。 |
| 插槽 | 默认插槽承载内容；具名插槽按用途命名，如 `prefix`、`suffix`、`empty`。作用域参数提供只读值和明确操作，不能直接改内部状态。 |
| 方法 | 仅暴露命令，如输入框的 `focus()`，通过模板 ref 获取。阻塞操作返回 Promise，不公开内部响应式存储。 |
| 状态 | `size` 使用各组件支持的官方取值。禁用阻止交互；只读保留查看、聚焦和复制，不允许变更。加载中保留布局并阻止重复提交。 |

### 受控与非受控

1. [模型组合函数](../../packages/ui/src/foundation/model.ts)在初始化时根据实际传入的属性判断受控状态，区分“未传属性”和显式 `false`、`0`、`null` 或空数组。传入模型属性时父级为唯一数据源。组件提出新值，等待父级回传；拒绝更新时 UI 不得悄悄保留另一份已提交值。
2. Ant 控件的受控值与默认值按官方 API 区分，避免同时传入。
3. 输入中的文本、正在编辑的草稿、展开动画是临时状态；不等同于已提交值。保存成功再替换基线，失败保留用户输入，取消恢复最近一次确认的值。切换主题不能重置这些状态。
4. 异步操作按实例和目标分配序号。切换目标、重置和卸载时中止可取消的请求，晚到结果不得覆盖新状态。取消不显示失败提示，真正的错误提供可重试入口。

## 主题、弹层与隔离

- 使用现有 `--m-surface`、`--m-input`、`--m-text`、`--m-secondary`、`--m-line`、`--m-primary`、`--m-soft`、`--m-negative`、`--m-radius` 和 `--m-popup-shadow`。组件局部变量以 `--prism-组件名-*` 命名并回退到共享变量，不重置 `.m-*` 或 `--m-*`。图标复用 `PrismIcon`。
- 主应用负责嵌入态主题，独立应用由[生命周期适配器](../../packages/micro/src/index.ts)初始化。保留 `:root:not([data-qiankun])` 保护；否则生产构建中被改写的子应用根样式会覆盖继承值。跨独立构建通过 CSS 与普通数据通信，不假设共享同一个 Vue 实例、注入键或全局 store。
- 气泡、对话框与抽屉直接使用 Ant Popover、Modal、Drawer。业务关闭守卫在页面处理，不要用全局 `#app` 查找微应用节点。
- [便签对话框](../prism-library/src/examples/demos/dialog-guard-demo.vue)和[备注抽屉](../prism-library/src/examples/demos/drawer-guard-demo.vue)统一检查各自的关闭入口：继续编辑只恢复输入焦点，明确放弃才丢弃草稿。抽屉在 `afterOpenChange` 后处理首焦点与回焦。
- 局部处理 Escape 和外部点击，模态窗口限制焦点，关闭后将焦点还给仍存在的触发元素。卸载及 `KeepAlive` 停用时关闭弹层、解绑监听和观察器，按需释放定时器、对象 URL 与请求，恢复进入前的状态。
- [useOverlayOpen(cancel?)](../../packages/ui/src/foundation/overlay.ts) 直接绑定 Ant 弹层的 `open`，停用或卸载时关闭仍打开的弹层并执行清理，不代替正常的保存、取消事件。需要指定初始焦点时参考[嵌套示例](../prism-library/src/examples/demos/dialog-nested-demo.vue)，每层独立使用 `useDialogFocus`，首焦点回调通过模板引用聚焦并返回是否成功。将返回值传给 `afterClose` 并设置 `:focus-trigger-after-close="false"`，避免重复回焦。Tab 循环和 Escape 仍由 Ant 处理。
- 嵌套示例的外层用 `transition-name=""` 取消内容缩放过渡，避免快速打开内层后，Ant 的外层入场回调把焦点从内层移走。两层都用 `destroy-on-close`，让指定首焦点的控件在重开时随可见内容重新挂载；阅读偏好仍由示例自身保存。
- [useTooltipOpen(triggerRef)](../../packages/ui/src/foundation/overlay.ts) 用于同时支持悬停与聚焦的 Ant Tooltip。传入触发区域的原生元素引用，返回值绑定 `v-model:open`。提示打开时在所在弹窗内容区或独立文档处理 Esc，不主动移动焦点；关闭、停用或卸载即解绑。参考[图标操作](../prism-library/src/examples/demos/tooltip-pin-demo.vue)与[禁用原因](../prism-library/src/examples/demos/tooltip-disabled-demo.vue)。

## 交互和验收底线

Ant 按钮、输入框和表单应保留原生语义。可聚焦元素有明显焦点环，错误文字与字段关联；不用颜色作为唯一反馈。弹层不能抢走其他微应用的键盘输入。遵循系统减少动画偏好。窄屏时表单转单列、对话框限制在可视区域，表格只在自身容器滚动。

每个新组件同时交付类型、默认值、键盘交互、双语 API、3–5 个交互示例和针对行为的测试。至少覆盖最小用法、业务组合和边界状态。纯函数用现有 Node 测试链路；Vue 集成交互在独立和嵌入两种模式验证，包括浅色、深色、五种强调色、390px 窄屏、键盘操作和反复挂卸载。具体顺序与可验收结果见[分期计划](./development-plan.md)。
