# Prism Web 自研组件架构

[现行主题与图标](./development.md#共享样式与主题) · [DataGrid](./data-grid.md) · [表单与基础组件](./forms-and-controls.md) · [开发计划](./development-plan.md)

**开发业务页面用 `@prism/ui`，查示例和 API 用 `prism-library`。** 前者是共享源码包，后者是可独立运行、也可嵌入宿主的子应用。基础控件、[SysUiDataGrid 和 SysUiDataGridColumn](./data-grid.md) 均可导入，组件库服务离线不影响业务页面使用它们。[表单和表单项](./forms-and-controls.md)支持配置式与插槽式开发。

## 现有能力

以 [@prism/ui 的入口](../../packages/ui/index.ts) 为唯一公共 UI 入口，已引入[共享样式](../../packages/ui/style.scss)。

- [19 组基础控件及相关类型](./forms-and-controls.md#首批基础组件)。`SysUiSelect` 的单选与多选默认支持按中英文标签和键值搜索，传 `:searchable="false"` 可关闭。
- [数据表格](./data-grid.md)：`SysUiDataGrid`、`SysUiDataGridColumn`、`createQuery`、`runGridQuery` 和[查询、编辑等类型](../../packages/ui/grid/core/types.ts)。列组件是表格的配置入口，不单独计作一个示例页。
- 主题、语言和公共视图：`SysUiIcon`、`SysUiModuleIcon`、`SysUiPopover`、`SysUiBrandMark`、`SysUiAppearance`、`SysUiLanguageMenu`、`SysUiThemeControls`、`SysUiStandaloneBar`、`SysUiUserAvatar` 等。
- [图标库](./development.md#共享图标库)：178 个离线图标，10 类业务语义、中英关键词和来源筛选，Vue / SVG 复制与 SVG 下载；`SysUiIcon` 还支持项目内可信 SVG Vue 组件，旧名称保持兼容。

Vue 是 [peer dependency](../../packages/ui/package.json)，不在组件内创建新的 Vue 应用。[@prism/components](../../packages/components/package.json) 目前是空占位包，不在其中建设第二套组件或主题。

### 与 Prism-Arch 联合建设

后续增量以[组件工作包 UI-01–07](./development-plan.md#组件库增量清单)和[图标工作包 ICON-01–03](./development-plan.md#图标库增量清单)为准。图标语义首批、分类检索及 SVG 组件与导出能力已落地；新组件 UI-01–07 仍为规划，不是当前导出。先补详情展示、持续反馈与骨架占位，再围绕角色授权补导航操作组合、权限树和远程选项。优先在已接真实服务的 Host 用户页验证，不重写已有 Form、DataGrid 或基础控件。

UI 包只接数据、状态及加载／保存回调；租户、权限定义、业务 DTO、接口地址和持久化仍由应用及 API 适配层负责。业务运行不使用 Mock，不意味着组件演示必须连接后端：静态示例和单元测试保留，明确区别于真实联合验收。图标继续使用离线白名单和稳定键，不默认加载完整图标集或在线服务；检索元数据与导出许可属于图库应用，不把双语搜索数据放进通用 UI 包。

### 在页面使用控件

工作区应用在 `dependencies` 声明 `"@prism/ui": "workspace:*"`。使用 `createMicroApp` 的项目已经由[适配器](../../packages/micro/src/index.ts)安装国际化，独立运行时初始化主题，嵌入时继承宿主主题、订阅语言变化。不要在页面重复安装。**只有自行创建 Vue 应用时**，才需要在入口挂载前完成以下初始化：

```typescript
import { createApp } from 'vue';
import { initTheme, installI18n } from '@prism/ui';
import App from './app.vue';

const app = createApp(App);
initTheme();
installI18n(app);
app.mount('#app');
```

业务页从包入口具名导入组件和类型，不需要全局注册。下面的选择器使用数字键 `0`，切换语言只改变显示文字，清空后恢复 `null`：

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { SysUiSelect, useI18n, type Option, type OptionKey } from '@prism/ui';

const { locale } = useI18n();
const category = ref<OptionKey | OptionKey[] | null>(null);
const options: Option[] = [
    { value: 0, label: '全部', labelEn: 'All' },
    { value: 1, label: '已完成', labelEn: 'Completed' },
];
</script>

<template>
    <sys-ui-select v-model="category" :options="options" clearable :aria-label="locale === 'en' ? 'Status' : '状态'" />
</template>
```

### 查看示例与源码

启动方式见[快速开始](../../README.md#开发启动)。组件库有 **23 个公开页面**：[综合示例](http://localhost:3104/controls)（默认页）、[图标库](http://localhost:3104/icons)和 21 个双语组件详情页。基础操作、数据录入、反馈与展示、数据展示四组只影响导航，不进入 URL。例如[独立表格](http://localhost:3104/data-grid)和[宿主表格](http://localhost:3100/library/data-grid)共用同一页。

[详情页](../prism-library/src/examples/example-page.vue)按[场景清单](../prism-library/src/examples/gallery.ts)提供快捷导航、使用说明、参数、事件、插槽、方法和类型。每页 3–5 个场景，共 80 个。[场景组件](../prism-library/src/examples/example-scenario.vue)通过两次 `import.meta.glob` 引用同一批 `./demos/*-demo.vue`：预览异步加载默认导出，展开或复制时才用 `?raw` 读取源码。剪贴板不可用时自动展开并选中代码。切换语言只更新演示和说明，不改变源码。

### 新增控件示例和 API

以现有 `input` 为例，新控件的**页面 ID、示例文件前缀和 API 键必须相同**。

1. 在 [controls](../../packages/ui/controls/) 添加 `sys-ui-xxx.vue`，按需提取纯函数和交互逻辑，补充[公共词典](../../packages/ui/messages.ts)，在 [index.ts](../../packages/ui/index.ts) 具名导出 `SysUiXxx` 及公开类型。如果控件已有导出，直接从下一步开始。
2. 在 [catalog.ts](../prism-library/src/catalog.ts) 的 `examples` 中增加 `example(id, 中文名, 英文名, 组 ID, order, icon)`，如 `example('input', '输入框', 'Input', 'fields', 10, 'message')`。新分组先在 `groups` 声明唯一的 `id`、`title`、`titleEn`、`order` 和可选图标，再让页面引用。现有的 `library.pages` 已展开 `examples`，不要重复登记。
3. 在 [demos/](../prism-library/src/examples/demos/) 新建 `<id>-demo.vue`、`<id>-<scenario>-demo.vue`，每个组件交付 3–5 个不同场景，复杂组件提供 5 个。参考[基础输入](../prism-library/src/examples/demos/input-demo.vue)和[校验](../prism-library/src/examples/demos/input-validation-demo.vue)，从公共入口导入组件，用实际操作和结果展示数据绑定。提示和无障碍名称提供中英文，通用文案放入[示例词典](../prism-library/src/examples/messages.ts)。不要另存一份源码字符串。
   在[基础场景](../prism-library/src/examples/scenarios.ts)、[表单及配套场景](../prism-library/src/examples/form-scenarios.ts)或[表格场景](../prism-library/src/examples/grid-scenarios.ts)中按展示顺序登记 `file`（文件名去掉 `.vue`）、`title`、`titleEn`、`description`、`descriptionEn`。在 [gallery.ts](../prism-library/src/examples/gallery.ts) 按页面 ID 汇总，确保每个文件只登记一次。
4. 在 [api.ts](../prism-library/src/examples/api.ts) 的 `exampleApi` 增加同名条目。`component` 填公开导出名，`usage` 用 `text(中文, 英文)`；`props`、`events`、`slots` 均为数组，没有则填 `[]`，按需增加 `methods` 和 `types`。每行用 `entry(名称, 类型或签名, 中文说明, 英文说明, 默认值?)`，例如 `entry('maxLength', 'number', '最大长度。', 'Maximum length.')`。默认值可传字符串或 `text(...)`，必填参数用 `REQUIRED`。`satisfies Record<(typeof examples)[number]['id'], Example>` 会检查遗漏的 API 键，但不会验证示例文件是否存在。
5. [本地路由](../prism-library/src/router/index.ts)把所有示例 ID 映射到同一详情视图，[应用入口](../prism-library/src/app.vue)通过 `PageOutlet` 传入 `id` 和本地化标题，按页面 ID 分别缓存。无需逐个添加详情路由或修改宿主；只有新增普通页面时才需要[补本地加载器](./development.md#页面和分组)。需要联合演示时再更新[综合示例](../prism-library/src/pages/controls.vue)。
6. 目录变化后检查 [注册 JSON](http://localhost:3104/prism.manifest.json) 和[路由测试](../prism-library/tests/router.test.ts)中的页面数量。验证两种模式的直达与刷新、菜单和搜索、切换示例后的状态、复制源码及双语 API；同时检查主题、键盘、窄屏和卸载清理。

## 分层与依赖

基础控件和表格将纯逻辑、Vue 交互与视图分开。表格使用独立的查询、草稿和字段校验引擎，不依赖表单实例，也不引入第三方表格运行时。当前内置 CSV，其他格式可在后续通过适配器接入。

```mermaid
flowchart TD
    A[主应用和独立子应用] --> P[公共入口与类型]
    P --> G[表格视图]
    P --> F[表单视图]
    P --> C[基础控件]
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
| [core/](../../packages/ui/core/) | 公共类型、数字约束、日期计算和层级选项等纯逻辑 | Vue、DOM、路由、存储 |
| [foundation/](../../packages/ui/foundation/) | `useBoundValue`、`useControlModel`、`useFloatingPanel`、层级交互和控件样式 | 业务接口、表单和表格 |
| [controls/](../../packages/ui/controls/) | 按钮、编辑器、反馈、分页和弹窗 | 具体表单或表格实例 |
| [form/core/](../../packages/ui/form/core/)、[form/view/](../../packages/ui/form/view/) | 字段注册、依赖、校验；配置布局和自由插槽 | 表格引擎、应用状态 |
| [grid/core/](../../packages/ui/grid/core/)、[grid/view/](../../packages/ui/grid/view/) | 查询、布局、变更集、CSV；远程协调、选择、编辑器与虚拟窗口 | 核心层不能反向依赖视图或 DOM |
| `adapters/`（规划） | 可选导出格式及协议转换；重依赖用动态导入 | 全局注册、默认打包 XLSX、写死后端 URL |

应用提供 `load`、`save`、字典、权限和下载服务。`@prism/mock` 只由演示页面或测试使用，组件包不依赖它，也不读取登录信息。应用通过公共入口按需导入组件和 `import type` 类型，组件库内部用相对路径指向具体实现，不反向导入公共入口。保留样式入口的副作用，确保仅用按钮时不会加载表格逻辑和导出依赖。

## 编写一个新组件的约定

脚本内的方法、常量、状态和模板引用遵循[Vue 内部命名规范](./development.md#vue-内部命名规范)。

| 项目 | 约定 |
| --- | --- |
| 命名 | `sys-ui-number-input.vue` → `SysUiNumberInput` → `<sys-ui-number-input>`；辅助配置组件同样使用 `sys-ui-*`。类型按领域命名，如 `NumberConstraints`。 |
| 属性 | TypeScript 使用 `camelCase`，模板使用 `kebab-case`。原生 `id`、`aria-*`、`name` 等落在实际交互元素上，而不是无关外壳。 |
| 双向绑定 | 编辑值用 `modelValue` / `update:modelValue`；命名模型用 `v-model:open`、`v-model:page` 等。数组与对象发出新快照，不改写传入的对象。 |
| 事件 | `update:*` 只请求更新，`change` 表示用户确认的有效变化；初始赋值、外部回填和回显不再触发业务提交。模板监听如 `@open-change`。 |
| 插槽 | 默认插槽承载内容；具名插槽按用途命名，如 `prefix`、`suffix`、`empty`。作用域参数提供只读值和明确操作，不能直接改内部状态。 |
| 方法 | 仅暴露命令，如输入框的 `focus()`，通过模板 ref 获取。阻塞操作返回 Promise，不公开内部响应式存储。 |
| 状态 | `size` 统一为 `sm / md / lg`，默认 `md`。禁用阻止交互；只读保留查看、聚焦和复制，不允许变更。加载中保留布局并阻止重复提交。 |

### 受控与非受控

1. [模型组合函数](../../packages/ui/foundation/model.ts)在初始化时根据实际传入的属性判断受控状态，区分“未传属性”和显式 `false`、`0`、`null` 或空数组。传入模型属性时父级为唯一数据源。组件提出新值，等待父级回传；拒绝更新时 UI 不得悄悄保留另一份已提交值。
2. 未传模型时使用对应 `defaultValue`、`defaultOpen`、`defaultPage` 或 `defaultPageSize` 初始化内部值；默认值只读取一次。同时给模型和默认值时开发环境会提示，以模型为准。`useControlModel` 只在用户提交不同值时发送 `update:modelValue` 和 `change`，外部回填、禁用或只读时不提交。
3. 输入中的文本、正在编辑的草稿、展开动画是临时状态；不等同于已提交值。保存成功再替换基线，失败保留用户输入，取消恢复最近一次确认的值。切换主题不能重置这些状态。
4. 异步操作按实例和目标分配序号。切换目标、重置和卸载时中止可取消的请求，晚到结果不得覆盖新状态。取消不显示失败提示，真正的错误提供可重试入口。

## 主题、弹层与隔离

- 使用现有 `--m-surface`、`--m-input`、`--m-text`、`--m-secondary`、`--m-line`、`--m-primary`、`--m-soft`、`--m-negative`、`--m-radius` 和 `--m-popup-shadow`。组件局部变量以 `--sys-ui-组件名-*` 命名并回退到共享变量，不重置 `.m-*` 或 `--m-*`。图标复用 `SysUiIcon`。
- 主应用负责嵌入态主题，独立应用由[生命周期适配器](../../packages/micro/src/index.ts)初始化。保留 `:root:not([data-qiankun])` 保护；否则生产构建中被改写的子应用根样式会覆盖继承值。跨独立构建通过 CSS 与普通数据通信，不假设共享同一个 Vue 实例、注入键或全局 store。
- [下拉面板](../../packages/ui/foundation/panel.ts)保留在当前应用的 DOM 内，浏览器支持时使用原生 `showPopover()` 避免祖先裁剪，并跟随锚点定位；[模态对话框](../../packages/ui/controls/sys-ui-dialog.vue)使用原生 `dialog.showModal()`。不默认传送到 `document.body`，也不使用全局 `#app` 查找。
- 局部处理 Escape 和外部点击，模态窗口限制焦点，关闭后将焦点还给仍存在的触发元素。卸载及 `KeepAlive` 停用时关闭弹层、解绑监听和观察器，按需释放定时器、对象 URL 与请求，恢复进入前的状态。

## 交互和验收底线

优先使用原生按钮、输入框和表单语义。可聚焦元素有明显焦点环，错误文字与字段关联；不用颜色作为唯一反馈。弹层不能抢走其他微应用的键盘输入。遵循系统减少动画偏好。窄屏时表单转单列、对话框限制在可视区域，表格只在自身容器滚动。

每个新组件同时交付类型、默认值、键盘交互、双语 API、3–5 个交互示例和针对行为的测试。至少覆盖最小用法、业务组合和边界状态。纯函数用现有 Node 测试链路；Vue 集成交互在独立和嵌入两种模式验证，包括浅色、深色、五种强调色、390px 窄屏、键盘操作和反复挂卸载。具体顺序与可验收结果见[分期计划](./development-plan.md)。
