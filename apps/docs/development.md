# 接入第 5 个子应用：报表中心

[快速开始](../../README.md) · [架构与运行机制](./architecture.md) · [部署与排障](./deployment.md)

本例在工作台、数据看板、任务清单和组件库之后接入 `prism-reports`。先用单页应用验证独立地址 `http://localhost:3105/` 和宿主 `/reports` 的通知，再按需添加[页面和分组](#页面和分组)。已有应用若能发布约定的注册 JSON，可直接从第 3 步开始。开发共享控件请看[组件开发指南](./component-architecture.md)。

本章是注册、导航与通信的接入示例，刷新计数和宿主通知不代表真实报表请求或持久化。正式业务必须按[联合开发边界](./development-plan.md#联合开发边界)接入真实 API，不能把此示例直接当作已接入的报表功能发布。

准备 Node.js ≥ 20.18.1 和 pnpm 9.15.9。以下命令使用 PowerShell，从仓库根目录执行。首次运行现有项目请先执行 `pnpm install --frozen-lockfile` 和 `pnpm dev`，确认 <http://localhost:3100/> 能打开，再按 `Ctrl+C` 停止服务。

## 1. 建立独立应用

从[数据看板](../prism-analytics/)复制必要的基础配置，不复制依赖目录、构建产物、环境覆盖文件、页面目录或业务数据。

```powershell
$source = '.\apps\prism-analytics'
$target = '.\apps\prism-reports'
if (Test-Path $target) { throw '目标目录已存在，请先确认目录内容' }
New-Item -ItemType Directory -Path "$target\src" | Out-Null
foreach ($file in 'package.json','tsconfig.json','index.html','.gitignore') {
    Copy-Item -LiteralPath "$source\$file" -Destination $target
}
Copy-Item -LiteralPath "$source\src\vite-env.d.ts" -Destination "$target\src"
Set-Content -LiteralPath "$target\.env" -Value 'VITE_PORT=3105' -Encoding ascii
```

将新目录中复制的 [package.json](../prism-analytics/package.json) 的 `name` 改为 `prism-reports`，保留原来的版本和 `dev`、`build`、`preview` 脚本。单页示例只需保留 `vue`、`ant-design-vue`、`@prism/micro` 和 `@prism/ui` 四个运行依赖，扩展多页时保留 `vue-router`。仅在实际使用时声明 `@prism/domain`、`@prism/utils`、`@prism/stores`。新业务不保留 `@prism/mock`，调用真实接口时在 `dependencies` 声明 `"@prism/api": "workspace:*"`。工作区内的包使用 `workspace:*`，不要在各子应用单独安装图标库。保留 [tsconfig.json](../prism-analytics/tsconfig.json) 的 `moduleResolution: "bundler"` 以解析子路径导出。根脚本按 `apps/prism-*` 目录筛选应用，采用上述命名即可参与批量开发、构建和预览。

编辑新应用的 [HTML 入口副本](../prism-analytics/index.html)，将标题改为 `Prism Web · 报表中心`，保留以下挂载点和模块脚本：

```html
<div id="app"></div>
<script type="module" src="/src/main.ts"></script>
```

新建 `apps/prism-reports/vite.config.ts`。第二个参数是 [ApplicationRegistration](../../packages/micro/src/registration.ts) 对象。`name` 同时用于 Qiankun 和注册协议；单页应用省略 `catalog`。工厂自动生成顶层 `version: 1`，无需手写 JSON 或部署注册服务。

```typescript
import { defineConfig } from 'vite';
import { createViteConfig } from '@setting/vite';

export default defineConfig((config) =>
    createViteConfig(config, {
        name: 'prism-reports',
        title: '报表中心',
        titleEn: 'Reports',
        description: '查看和刷新业务报表。',
        descriptionEn: 'View and refresh business reports.',
        icon: 'mdi:file-chart-outline',
    }),
);
```

新建 `apps/prism-reports/src/main.ts`。不要再调用一次 `createApp().mount()`，也不需要自行实现 Qiankun 钩子。

```typescript
import { createMicroApp } from '@prism/micro';
import App from './app.vue';

createMicroApp(App);
```

新建 `apps/prism-reports/src/app.vue`。本地状态和按钮始终可用，宿主通知是可选能力。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import AButton from 'ant-design-vue/es/button';
import { useMicro } from '@prism/micro';
import { PrismStandaloneBar, PrismIcon } from '@prism/ui';

const { host } = useMicro();
const refreshCount = ref(0);

/** 演示刷新与可选的宿主通知，不发起真实报表请求。 */
function refreshReports() {
    refreshCount.value += 1;
    host?.notify('报表已刷新');
}
</script>

<template>
    <prism-standalone-bar v-if="!host" />
    <div :class="{ 'm-standalone': !host }">
        <section class="m-card">
            <h1 class="m-title">报表中心</h1>
            <p>{{ host ? '嵌入运行' : '独立运行' }} · 已刷新 {{ refreshCount }} 次</p>
            <a-button type="primary" @click="refreshReports">
                <template #icon><prism-icon name="refresh" /></template>
                刷新报表
            </a-button>
        </section>
    </div>
</template>
```

## 2. 先验证独立模式

```powershell
pnpm install
pnpm --filter @setting/vite run build
pnpm --filter prism-reports run dev
```

打开 <http://localhost:3105/>，点击「刷新报表」确认计数变化。检查 <http://localhost:3105/prism.manifest.json> 返回 `application/json`，顶层 `version` 为数字 `1`、`name` 为 `prism-reports`，而不是 SPA 回退的 HTML。构建后同一资源位于 `dist/prism.manifest.json`。

新包首次安装会更新工作区锁文件。升级共享 Vite 工厂后，先重建 `@setting/vite`，再重启使用旧配置的开发服务；只刷新浏览器无法增加注册端点。验证完成后按 `Ctrl+C` 释放端口。

## 3. 注册并联调

在[宿主来源表](../prism-host/src/modules/manifest.ts)的 `manifest(env)` 返回数组末尾追加以下对象。宿主只配置可信入口与策略，不复制标题、图标、页面目录或视图，不改菜单、主路由或 Qiankun 加载器。

```typescript
{
    name: 'prism-reports',
    entry: env.VITE_REPORTS_ENTRY || 'http://localhost:3105/',
    basePath: '/reports',
    order: 50,
    enabled: true,
},
```

在[开发身份](../prism-host/src/session/demo.ts)中给 `admin` 的 `permissions` 添加 `prism-reports`。无 `catalog` 的单页应用用模块名授权。注册 JSON 只声明页面可用，不授予访问权限。使用 HTTP 模式时由当前用户接口返回权限码。

执行 `pnpm dev`，访问 <http://localhost:3100/reports>。如进入 `/login`，点击「一键填入」并以 `admin` 登录，应自动回到报表。确认页面出现、按钮能发送宿主通知，工作台出现新卡片，搜索能找到报表。切换主题时计数不变；切到其他应用再回来时计数重置为零。退出并以 `reader` 登录，直接访问该地址应显示无权提示。

- **命名与显示**：`name` 必须唯一且与子应用 Vite 配置一致。菜单使用 `title`，工作台卡片还会显示 `description`。`icon` 建议使用[共享图标库](#共享图标库)中的名称。`/login` 及其子路径是保留前缀。完整规则见[清单契约](./architecture.md#清单契约)。
- **排序和固定**　`order` 越小越靠前，同序按声明顺序。Host 首页 `/` 按此顺序显示有权访问的在线应用。`pinned: true` 只指定初始固定的子应用默认页。`basePath` 省略时回退到 `/app/${name}`。替换已有路径时可把原前缀放入 `legacyBasePath`，保留原有 `entry` 和资源地址。详见[旧链接规则](./architecture.md#应用改名与旧链接)。
- **离线与重连**：宿主立即并行探测，之后每 5 秒探测一次，每轮超时 2.5 秒。让报表服务暂时离线，确认菜单、搜索、标签和工作台快捷入口随之撤下，原深链保留；恢复服务后无需重启宿主即可自动打开。未变的注册信息不会让计数重置。
- **停用与恢复**：改成 `enabled: false`，重启主应用开发服务器。生产环境重建并发布主应用。直接访问旧路由将显示找不到页面；全部停用时显示空状态。改回 `true` 即可重新接入。停用不改变按目录筛选的批量脚本。
- **永久移除**：先按[下线流程](./deployment.md#构建与发布)停用模块。确认没有其他调用方后，再删除清单项和对应的主应用入口变量。若还要从工作区移除该包，移出应用目录后执行 `pnpm install` 同步锁文件。
- **只启动必要应用**：共享配置构建完成后运行 `pnpm --filter prism-host --filter prism-reports --parallel run dev`，直接访问报表路径。未启动的其他启用来源仍会被探测，但不显示在线入口。
- **独立发布**：主应用配置 `VITE_REPORTS_ENTRY`，报表应用单独配置 `VITE_PUBLIC_BASE`，见[生产部署](./deployment.md)。来源和协议不变时，只需发布报表的注册文件、HTML 和分包。

## 4. 扩展为多页面应用（可选）

数据看板的依赖清单已包含 Vue Router。若已移除，先执行 `pnpm --filter prism-reports add vue-router@^4.6.5`。把上面的 `src/app.vue` 移到 `src/pages/list/index.vue`，移除 `PrismStandaloneBar` 的导入、工具栏和 `.m-standalone` 外层 `div`，保留计数、通知和卡片。新增 `src/pages/detail/index.vue`：

```vue
<template>
    <section class="m-card">
        <h1>报表详情</h1>
        <router-link :to="{ name: 'list' }">返回列表</router-link>
    </section>
</template>
```

### 页面和分组

新建 `src/catalog.ts`。`defaultId` 指向页面 ID，不是路径。`groups` 用于菜单层级，页面用 `group` 引用组 ID；不填 `group` 即直属页。页面、组分别按 `order` 升序，直属页在组之前。`path` 为模块内唯一的静态相对路径，不能带宿主前缀、首尾斜杠、查询串或动态参数。

```typescript
import type { PageCatalog } from '@prism/micro';

export const reports = {
    defaultId: 'list',
    groups: [{ id: 'analysis', title: '分析', titleEn: 'Analysis', order: 10 }],
    pages: [
        { id: 'list', path: 'list', title: '报表列表', titleEn: 'Report list', order: 10 },
        { id: 'detail', path: 'detail', title: '报表详情', titleEn: 'Report details', group: 'analysis', order: 20 },
    ],
} as const satisfies PageCatalog;
```

在报表 `vite.config.ts` 中添加 `import { reports } from './src/catalog';`，并在第 1 步的注册对象中加 `catalog: reports,`。不要把视图加载器放进目录，也不需要在宿主补默认页。参考[组件库注册](../prism-library/vite.config.ts)。

新建 `src/router/index.ts`，每个页面 ID 对应一个本地视图加载器。直接返回 `import()` 的结果；[共享路由工厂](../../packages/micro/src/router.ts) 负责默认页和模块内兜底，嵌入时使用 Memory History 和宿主导航桥，独立时使用部署目录下的 Web History。

```typescript
import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { reports } from '../catalog';

/** 按页面 ID 懒加载视图；测试可以传入内存历史。 */
export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(context, reports, {
        list: () => import('@/pages/list/index.vue'),
        detail: () => import('@/pages/detail/index.vue'),
    }, createHistory);
}
```

将 `src/main.ts` 替换为下面的代码。`setup` 在每次挂载时创建 Router，返回清理函数，卸载时释放导航订阅和历史监听。

```typescript
import { createMicroApp } from '@prism/micro';
import App from './app.vue';
import { createAppRouter } from './router';

createMicroApp(App, (app, context) => {
    const router = createAppRouter(context);
    app.use(router);
    return router.dispose;
});
```

新建 `src/app.vue`。独立模式从同一目录生成分组导航；嵌入交给宿主。两种模式都用 `PageOutlet` 按页缓存视图。

```vue
<script setup lang="ts">
import { useMicro } from '@prism/micro';
import PageOutlet from '@prism/micro/page-outlet';
import { pageSections } from '@prism/micro/registration';
import { PrismStandaloneBar, useLocalizedTitle } from '@prism/ui';
import { reports } from './catalog';

const { host } = useMicro();
const sections = pageSections(reports.pages, reports.groups);
const getLocalizedTitle = useLocalizedTitle();
</script>

<template>
    <prism-standalone-bar v-if="!host" />
    <div :class="{ 'm-standalone': !host }">
        <nav v-if="!host" class="m-card">
            <div v-for="section in sections" :key="section.group?.id">
                <strong v-if="section.group">{{ getLocalizedTitle(section.group) }}</strong>
                <router-link v-for="page in section.pages" :key="page.id" :to="{ name: page.id }">
                    {{ getLocalizedTitle(page) }}
                </router-link>
            </div>
        </nav>
        <page-outlet :catalog="reports" />
    </div>
</template>
```

改用 `catalog` 后，将开发用户 `admin` 的 `prism-reports` 替换为 `prism-reports:list`、`prism-reports:detail`。多页应用按 `${name}:${id}` 授权，模块名不再代表所有页面。重启报表服务，核对注册 JSON 中的 `catalog`，刷新宿主以重新读取开发身份。

分别访问 <http://localhost:3105/list> 和 <http://localhost:3100/reports/list>，刷新均应显示列表。进入「分析 → 报表详情」，宿主地址应为 `/reports/detail`，不是 `/reports/analysis/detail`。点「返回列表」验证计数仍在，后退和前进各只切换一次。关闭或局部刷新列表标签只清除该页缓存。

继续新增页面时同步添加 `pages` 记录、视图文件、同 ID 的加载器和相应用户的页面权限；加组时补 `groups` 并让页面引用它。菜单、面包屑、搜索、标签随注册和授权更新。参见[工作台入口](../prism-workbench/src/main.ts)、[组件库独立导航](../prism-library/src/app.vue)和[路由机制](./routing-design.md)。

## TypeScript 与组件命名

五个应用都继承[共享基础配置](../../settings/tsconfig/base.json)。在应用自身的 `devDependencies` 中声明 `"@setting/tsconfig": "workspace:*"`，而不是只依赖根包。沿用[看板](../prism-analytics/tsconfig.json)或[任务清单](../prism-tasks/tsconfig.json)的配置时保留它们的严格函数类型、隐式 `any` 和 `switch` 穿透检查，应用和 Vite 配置由同一份 `tsconfig.json` 检查。

- `extends` 指向 `@setting/tsconfig/base.json`；应用用 `moduleResolution: "bundler"` 解析包导出，开启 `isolatedModules`、`noEmit`。`vue-tsc` 负责类型检查，Vite 负责产物。
- `paths` 在应用内声明 `"@/*": ["./src/*"]`，与 [Vite 的 `@` 别名](../../settings/vite/src/index.ts) 对齐。不要在共享配置里加 `baseUrl` 指向配置目录，也不要只在 TypeScript 声明 Vite 未实现的 `#/*`。
- `include` 覆盖 `src` 下的 `.ts`（含 `.d.ts`）、`.tsx`、`.vue`、`tests/**/*.ts` 和 `vite.config.ts`。业务类型不从 `@prism/mock` 导入；组件示例和单元测试可使用静态样例。

从根目录核对合并后的配置并检查两个应用：

```powershell
pnpm --filter prism-host exec vue-tsc --showConfig
pnpm --filter prism-host --filter prism-workbench exec vue-tsc --noEmit
```

基础组件从 `ant-design-vue` 按需导入，布局使用 Tailwind CSS 工具类，不做二次封装。项目专用组件在 [UI 入口](../../packages/ui/src/index.ts) 使用 `PrismXxx` 命名导出，在 `.vue` 文件名和模板里使用 `prism-xxx`。例如 `prism-icon.vue` → `PrismIcon` → `<prism-icon />`。从 `@prism/ui` 具名导入，不通过相对路径跨包读取内部文件。应用本地页面和布局无需改成组件库前缀；现有 `.m-*` 样式类与 `--m-*` 变量保持不变。新组件的设计约定见[组件架构](./component-architecture.md)。

### 公共命名与方法注释规范

适用于主应用、子应用、共享包和构建配置。先按[目录约定](./architecture.md#新代码放在哪里)确定归属，新增或修改代码遵循下表。修改既有公共接口时同步更新导出、调用方、示例和测试，不为改名破坏外部协议。

| 对象 | 规则 | 示例 |
| --- | --- | --- |
| 工作区包、应用、文件、目录 | 包按职责命名；路径使用小写短横线，测试用同名 .test.ts | @prism/utils、prism-tasks、query-controls.ts、options.test.ts |
| 组件 | 官方组件局部别名 A 开头，共享业务组件 Prism 开头；页面私有组件不加统一前缀 | ASelect / a-select、PrismDataGrid / prism-data-grid、TaskItem / task-item |
| 接口与类型 | PascalCase，按数据角色命名，不加 I 或 T 等冗余前缀 | TaskFilter、TreeNode、GridQuery |
| 方法 | camelCase，动词加对象；create 创建、get 读取、load 异步加载、format 展示、to 转换、parse 解析、build 构造结构 | createSearchMatcher、formatCurrency、buildTree、toTeamOption |
| Vue 契约 | props 用 camelCase，模板属性和自定义事件用 kebab-case，保留 Vue 约定的 update:modelValue；Store 使用 use...Store | pageSize、page-size、field-change、useReportStore |
| 数据和单位 | 集合用复数，键名使用 Id / Ids，数值在有歧义时标明单位；协议字段在边界处转换 | taskIds、delayMs、amountCents、SCROLL_INTERVAL_MS |

**方法使用注释**：新增或修改的方法必须在声明上方添加 JSDoc，说明调用场景和返回语义；涉及单位、空值、异常、异步取消或资源释放时写明相应约束。公共方法应给出不明显的使用示例，第三方方法复用原类型及文档，不为加注释再包装一层。参考[树构建](../../packages/utils/src/collection.ts)和[下载](../../packages/utils/src/download.ts)。

**公共化与依赖方向**：先查[公共工具](../../packages/packages.md)和现有依赖，新增公共能力必须有实际调用方与针对性测试。应用负责业务规则，组件负责交互和生命周期，工具函数通过参数或回调接收差异，不读取应用 Store、路由或翻译。跨包从公开入口导入，不反向依赖业务代码。纯计算与浏览器、Node.js 副作用隔离，不创建只转发调用的类或组件。

### Vue 内部命名规范

宿主、微应用和共享组件遵循同一规则。文件名用小写短横线，如 `metric-cards.vue`；导入的组件、类型和接口用 `PascalCase`，如 `MetricCards`、`TaskFilter`。

| 对象 | 命名方式 | 示例 |
| --- | --- | --- |
| 静态配置、约定值 | `UPPER_SNAKE_CASE`；有单位时写明单位 | `CONTROL_SIZES`、`MODULE_LOAD_WARNING_DELAY_MS` |
| 局部变量、响应式状态、计算结果 | `camelCase`，用表达业务含义的名词，集合用复数 | `currentPage`、`selectedMemberIds`、`filteredOptions` |
| 布尔状态和判断函数 | `is`、`are`、`has`、`can`、`should` 等开头 | `isLoading`、`areAllTagsSelected`、`canCloseEditDialog()` |
| DOM 和组件实例 | 以 `Ref` 结尾，模板 `ref` 与脚本变量同名 | `searchInputRef`、`dialogRef` |
| 业务方法 | `camelCase`，动词 + 操作对象 | `saveTaskDraft()`、`toggleTabPin()`、`getOptionLabel()`、`formatNumber()` |
| 事件处理 | `handle` + 对象或事件；复杂表达式移到脚本 | `handleSearchKeydown()`、`handleFontSizeChange()` |
| 组合函数 | `use` + 功能 | `useQueryControls()`、`useLocalizedTitle()` |

**按含义区分常量和状态，不按 `const` 关键字区分。** `ref`、`computed`、组合函数返回值和运行时计算的数据仍用小驼峰。`props`、`emit`、`route`、`router`、`t` 等框架惯用名可保留。

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { Input as AInput } from 'ant-design-vue';

const MAX_QUERY_LENGTH = 80;
const searchInputRef = ref<InstanceType<typeof AInput>>();
const searchQuery = ref('');

/** 清空关键词后保留键盘焦点，便于立即重新检索。 */
function clearSearch() {
    searchQuery.value = '';
    searchInputRef.value?.focus();
}
</script>

<template>
    <a-input ref="searchInputRef" v-model:value="searchQuery" type="search" :maxlength="MAX_QUERY_LENGTH" @keydown.esc="clearSearch" />
</template>
```

内部重命名不改变公开契约。用 `defineExpose({ openLock: openLockDialog })` 保留调用方的方法名。同步检查 `v-model:open`、事件、插槽参数、CSS 类名和翻译插值键，例如 `t('controls.dateHelp', { year: currentYear })`。

`pnpm lint` 包含以下两项检查：

- `pnpm lint:layout`：[目录检查](../../settings/lint/layout.mjs)限制应用源码根文件、`pages/<page>/index.vue`、运行时包公开入口及源码命名。语言代码 `zh-CN.ts`、类型声明与 Sass 局部文件保留各自约定。页面私有逻辑就近放置，多个页面共用再提取到 `features/`、`composables/` 或 `components/`；应用词典由 `locales/index.ts` 组合中文和英文。
- `pnpm lint:eslint`：[共享 ESLint 规则](../../settings/lint/eslint.ts)检查应用和公共包源码、工程配置、单元测试及浏览器用例的命名和方法 JSDoc。测试可从 `../src` 读取同包实现，跨包必须使用公开入口。`const` 可用小驼峰或全大写下划线，允许 `_`、`__` 回调占位符。注释是否准确说明用法、布尔前缀、`Ref` 后缀和外部协议兼容性由评审确认。

依赖规则针对静态导入：应用运行时不能引用构建配置、`@prism/utils/node` 或其他包的私有源码。业务页面、Store 和模型不导入 Mock；既有演示只在装配点和指定会话适配文件保留。`model.ts`、UI 的 `core`、请求和 API 层不引用视图、Vue、Pinia 或 DOM / 下载子入口。纯领域入口不导入 Vue，注入契约放在 `@prism/domain/vue`。公共工具不依赖上层包。动态加载与资源释放仍需结合测试和评审检查。

## Pinia 状态管理

业务 Store 放在各应用的 `src/stores/`，从 [@prism/stores](../../packages/stores/src/index.ts) 导入 `defineStore` 和 `storeToRefs`。`createMicroApp` 已为本次挂载安装 Pinia，不要为同一个 Vue App 再安装一次。只有跨页面或跨组件复用的状态需要进入 Store。

```typescript
import { defineStore } from '@prism/stores';
import { ref } from 'vue';

export const useReportStore = defineStore('reports.workspace', () => {
    const selectedReport = ref<string>();
    return { selectedReport };
});
```

在组件 `setup` 中使用 `const { selectedReport } = storeToRefs(useReportStore())`，直接从 Store 调用 action。在组件之外使用 `useReportStore(pinia)`：微应用的 `createMicroApp(App, (app, context, pinia) => { ... })` 会传入本次实例；宿主从 `installStores(app)` 的返回值取实例。不要在模块顶层获取 Store，也不要通过 `HostBridge` 共享它。

- 新 Store 默认不持久化。设备偏好可参考 [Host 偏好 Store](../prism-host/src/stores/preferences.ts)，用 `persistedRef` 逐字段指定键、存储和解析校验。不要存储凭据、身份、权限或服务端业务数据。
- Host 账号级 Store 使用 `{ resetOnAccountChange: true }`，Setup Store 自行实现 `$reset()`；会话结束时先清缓存，再重置内存。重置不能重新写入旧快照。[标签 Store](../prism-host/src/stores/tabs.ts) 单独按在线且获授权的页面恢复，不能直接反序列化整份 Store。
- 页面切换或局部刷新不会释放应用 Store。参考 [数据看板](../prism-analytics/src/stores/analytics.ts)：概览与报表共享历史采样，筛选和图表交互仍在页面内；应用卸载后状态随 Pinia 一起释放。新业务的历史数据仍须使用真实 API。

## 共享样式与主题

工作区统一使用 **Dart Sass 的 SCSS 语法**。根目录提供 `sass`，由[共享 Vite 工厂](../../settings/vite/src/index.ts)启用现代编译器接口。优先用 Tailwind 做布局，单页、组件和根视图的专属样式写 `<style scoped lang="scss">`，只有应用内真正共享的规则才放 `src/styles/index.scss`。涉及 Ant 内部节点时限定 `:deep()` 的作用范围，验证弹窗、插槽和窄屏布局。VS Code 可用 `vue3-scss` 模板。复用样式使用 `@use` 及局部 mixin；不要把运行时主题换成编译期 Sass 常量，也不要在每个组件内重复引入整份主题。

新页面从 [@prism/ui](../../packages/ui/src/index.ts) 导入项目专用组件，入口已引入[共享样式](../../packages/ui/src/styles/index.scss)。参考上面的报表页面，仅在 `!host` 时显示 `PrismStandaloneBar` 和使用 `.m-standalone` 外边距容器。独立运行由适配器初始化主题；嵌入运行由主应用统一控制，不要在子页面重新调用 `initTheme()` 或修改 `document` 根节点。

| 场景 | 复用的类或 CSS 变量 |
| --- | --- |
| 卡片、标题、面板头部 | `.m-card`、`.m-title`、`.m-panel-heading` |
| 表单和操作 | `.m-input`、`.m-button`、`.m-icon-button`、`.m-task` |
| 页面、面板、边线 | `--m-bg`、`--m-surface`、`--m-line` |
| 正文、次要文字、辅助信息 | `--m-text`、`--m-secondary`、`--m-muted` |
| 强调色、浅底、间距与圆角 | `--m-primary`、`--m-soft`、`--m-gap`、`--m-radius` |

业务布局使用局部样式，如 `color: var(--m-primary)`。不要写死白底、黑字或各自维护深色样式表。通过顶部的明暗按钮和调色板测试蓝色、紫色、青绿、橙色和玫红；刷新检查偏好是否保留。不同端口独立记忆偏好，详见[主题与数据共享](./architecture.md#主题与数据共享)。

明暗按钮使用 `@click="toggleThemeMode"`，从 `@prism/ui` 导入该函数。新主题从按钮中心向外展开，开启「减少动态效果」或浏览器不支持 View Transitions 时直接切换。首次加载和单独更换主题色不触发此动画。

## 共享图标库

打开组件库的[图标页](http://localhost:3100/library/icons)或[独立图标页](http://localhost:3104/icons)。当前有 **178 个离线 SVG 图标**（169 个 Lucide、8 个 MDI、1 个本地 Prism SVG），覆盖导航、操作、反馈、身份组织、任务日程、消息、文件、运维、报表、主题设备等 10 类。支持中英文名、关键词、分类与来源组合筛选，空格分隔的多个关键词需同时匹配。点选后可预览、复制 Vue / SVG 源码或下载 SVG；复制失败时选中源码供手动复制。业务组件只需引入 `PrismIcon`：

```vue
<script setup lang="ts">
import { PrismIcon } from '@prism/ui';
</script>

<template>
    <prism-icon name="dashboard" :size="20" />
    <prism-icon name="shield-user" size="xl" />
    <prism-icon name="mdi:chart-areaspline" :size="20" />
</template>
```

- `name` 由 `IconName` 约束，`size` 默认 `md`，支持 `xxs`、`xs`、`sm`、`md`、`lg`、`xl`、`xxl` 和数字像素，颜色继承文字。组件通过 SVG 的 `width` / `height` 统一尺寸。图标本身对读屏器隐藏且不可聚焦；纯图标按钮需提供 `aria-label`。
- **新增命名图标**：在[注册表](../../packages/ui/src/icons/registry.ts)中从 `@lucide/vue` 按名称导入组件，或从 `@iconify-icons/mdi/<图标名>` 默认导入单个数据模块。把组件或数据追加到 `icons` 对象，例如 `report: FileChartColumn` 或 `'mdi:file-chart-outline': report`。后者已注册，可直接复用，保留 MDI 的 `mdi:` 前缀。`IconName`、`iconNames` 自动更新；还需在[图库元数据](../prism-library/src/pages/icons/catalog.ts)补齐中英标签、关键词和分类。新本地图标同时补来源映射和所需许可；[覆盖测试](../prism-library/tests/icons.test.ts)检查所有公开键是否恰好登记一次。
- 使用本地静态导入和 `@iconify/vue/offline`，无需在线服务，不要整包导入图标集。模块清单通过 [PrismModuleIcon](../../packages/ui/src/icons/prism-module-icon.vue) 渲染，兼容旧的 SVG 路径数据；未知名称显示 `grid`，已有键保持不变。修改后在主应用菜单、工作台快捷入口和图库分别验证。

**使用项目内可信 SVG**：把图形写成单根 `<svg>` 的 Vue 组件，保留正确 `viewBox`，使用 `currentColor`；不要固定 `width` / `height`，让组件继承属性。通过 `icon` 局部使用，无需全局注册，也不需要 SVG loader：

```vue
<script setup lang="ts">
import { PrismIcon } from '@prism/ui';
import CustomIcon from './icons/custom-icon.vue';
</script>

<template>
    <prism-icon :icon="CustomIcon" :size="24" />
</template>
```

`icon` 的类型为 Vue `Component`，同时传入时优先于 `name`。也可参考[本地 Prism SVG](../../packages/ui/src/icons/prism-logo-glyph.ts)静态加入注册表，再按名称使用。仅接受代码审查过的项目内组件；不提供任意 SVG 上传、源码粘贴、接口注入或 `v-html` 入口。图形不包含脚本、事件属性、外部链接及固定 ID，避免重复渲染冲突。需要 `defs` 的复杂图形应先处理实例 ID 隔离，不直接注册未经审查的 SVG。

导出从可信预览节点克隆，规范为 24 × 24，保留 `viewBox` 和 `currentColor`，去掉图库样式与 Vue scoped 属性。SVG 的 `metadata` 携带来源、规范化说明及相应许可文本，分发时保留这些声明；Vue 用法仍依赖本仓库的离线注册表。检索元数据和导出许可仅由图库页加载，不进入业务应用。动态图标名称会保留整个注册表，不能宣称静态导入就完全按单图标裁剪；实测体积与后续治理见[图标增量清单](./development-plan.md#图标库增量清单)。

## 请求、会话与权限

[宿主开发身份](../prism-host/src/session/demo.ts)只在开发模式且 `VITE_SESSION_MODE=mock` 时启用。在登录页点击「一键填入」，保留密码，用户名用 `admin`（全部演示页面和任务操作）、`reader`（只读任务列表）或 `guest`（无页面权限）。先退出再切换账号。模拟验收和真实协议进度见[任务 B](./parallel-b-request-auth.md#前端验收记录)。

- **接入请求**：[请求客户端](../../packages/request/src/index.ts)负责传输和结构化错误，[业务 API](../../packages/api/src/index.ts)负责参数转换和响应校验。将受保护的业务调用交给宿主的 [session.run](../../packages/auth/src/index.ts)，把回调收到的 `AbortSignal` 传给业务接口，由会话统一处理 401 和 403。可为同一资源的 GET / HEAD 指定 `latestKey` 取消过期读取。`aborted` 不弹错，`validation` 按字段回填；写入时防重复提交，结果不明时不自动重发。
- **读取身份**：使用权限的应用声明 `"@prism/auth": "workspace:*"`。从 `usePermission()` 获取 `snapshot`、`hasRole` 和 `hasPermission`。嵌入时[微应用适配器](../../packages/micro/src/index.ts)订阅宿主只读快照，卸载时取消订阅。不要另建登录表单、跨应用传递 Vue 实例或保存令牌。
- **检查操作**：页面授权不等于写权限。现有演示模板按 `hasPermission(taskActions.create)` 等表达式控制入口，提交时按最新快照再判断。演示新增、编辑、删除和迁移分别用 `tasks.create`、`tasks.edit`、`tasks.delete`、`tasks.move`。编辑同时改变状态时还需迁移权限，见[任务命令](../prism-tasks/src/features/tasks/commands.ts)。这些操作码尚不是已发布的 Prism-Arch 任务权限；真实接入需先确认后端定义和兼容映射，接口始终执行服务端授权。
- **独立开发**：任务清单和工作台在各自开发配置中显式设置 `VITE_STANDALONE_USER=demo`。只有独立开发且没有宿主上下文时才使用模拟身份。嵌入时没有权限桥、或生产独立运行时，默认不提供写操作。

## 使用模拟数据

**本节记录待迁移的演示实现，不是新增业务的接入方式。** 业务只使用真实 API；组件示例和单元测试可以保留静态数据。接口未就绪显示尚未接入，接口失败显示错误，不用 Mock 或成功空列表兜底。迁移与发布门槛见[联合开发方案](./development-plan.md#联合开发边界)。

[共享 Mock 包](../../packages/mock/src/index.ts) 直接导出演示数据和函数，不负责认证，也不会启动额外的 HTTP 服务。现有演示应用通过 `"@prism/mock": "workspace:*"` 使用它，后续按业务逐步移除，不继续扩展为真实服务替身。

- [指标定义](../../packages/domain/src/traffic.ts)与[样本](../../packages/mock/src/traffic.ts)分离。工作台注入 14 天 `traffic`，看板注入 28 天 `trafficHistory`。样本按日升序，最后一条代表今天。通过 `@prism/domain/vue` 的 `useTraffic()` 消费；缺少来源时明确报错，不自动拼接记录。
- [任务会话](../../packages/mock/src/task-session.ts)在[任务清单](../prism-tasks/src/app.vue)和[工作台](../prism-workbench/src/app.vue)根组件用 `provideTaskSession()` 创建。页面从 `@prism/domain/vue` 导入 `useTaskSession()` 复用当前挂载的数据，通过 `add`、`update`、`move`、`remove` 修改并同步保存。宿主同一标签页切换应用时从 `sessionStorage` 重读，独立端口之间不共享。[任务适配器](../../packages/mock/src/tasks.ts)兼容旧缓存，保存空数组表示已清空；退出登录调用 `clearTasks()` 删除缓存，下次加载恢复初始数据。
- [TaskSession](../../packages/domain/src/vue/index.ts) 在读取或清理受阻时设置 `failure = 'load'` 并拒绝写入。页面给出 `retryLoad()` 入口，重新读取成功后再显示任务。可正常清理的损坏快照沿用恢复样本的处理。写入失败时 `failure = 'save'`，`add` 返回 `undefined`，其余写操作返回 `false`。页面保留草稿和选中项，成功后再清空输入或关闭弹窗。切换编辑上下文可用 `clearSaveFailure()` 清除保存提示。
- [通知 Store](../prism-host/src/stores/notifications.ts)依赖读写契约，实际的 `load`／`save` 由[宿主入口](../prism-host/src/main.ts)提供。

生产构建已隔离开发认证，但仍有业务模拟数据，包括 [Host 通知](../prism-host/src/components/notification-center.vue)。接入真实服务时先配置[宿主会话](./deployment.md#宿主会话配置)，再按业务替换读写适配器，处理异步加载、取消、错误与空状态。真实协议的差异集中在 API 适配器中转换；Cookie Web 与通用 Bearer API 的区别见[接入边界](./prism-arch-integration.md#联合开发与当前边界)。仅切换 `arch` 或构建成功不能作为业务去 Mock 验收。

## 开发约定

1. 用 `useMicro()` 获取上下文。嵌入时从 `host.modules` 读取当前用户获准访问的在线应用，按需用 `host.onModulesChange?.(listener)` 订阅变化，调用 `host.openModule(item.name)` 跨应用跳转，不要拼装其他模块的 URL。组件级定时器、订阅和请求在 `onUnmounted` 中清理，缓存页面在 `onDeactivated` 中暂停需停止的工作；应用级资源在挂载清理回调中释放。
2. 使用局部样式或模块根类名。避免直接选择 `body`、`#app`，避免在全局 `document` 中寻找嵌入页根节点。弹层优先挂在子应用自身的 DOM 内。
3. `vite-plugin-qiankun` 在开发模式改写模块入口。嵌入时不要依赖 HMR 保留状态；若改动未生效先整页刷新。改动清单、插件名、端口或环境文件后，重启相应服务。
4. 提交前执行 `pnpm check` 和 `pnpm test:e2e:demo`，再按[验收清单](./deployment.md#验收清单)走查。单测放在 `apps/prism-*/tests/`、`packages/*/tests/` 或 `settings/*/tests/` 下，文件名以 `.test.ts` 结尾。浏览器用例放在 `tests/e2e/` 下，文件名以 `.spec.ts` 结尾。Husky 在提交前对暂存文件运行 lint-staged，Commitlint 校验提交信息。把新增清单项、包配置和锁文件变更一起评审。
