# 统一页面导航与子应用路由

[运行时发现](./architecture.md#可信来源与运行时发现) · [新增页面和分组](./development.md#页面和分组) · [部署验收](./deployment.md#验收清单)

**嵌入时只有宿主写浏览器历史。** 宿主按当前用户的权限过滤在线目录，用过滤结果生成路由记录、菜单、标题、面包屑、搜索和标签。子应用按宿主确认的地址加载本地视图。宿主不打包子应用的 Vue 文件，子应用仍可独立打开。

以组件库图标页为例：

| 标识 | 当前值 | 用途 |
| --- | --- | --- |
| `name` | `prism-library` | 校验注册信息、匹配 Qiankun 生命周期 |
| `entry` | `http://localhost:3104/` | 获取注册 JSON 和入口 HTML，不是宿主菜单地址 |
| `basePath` | `/library` | 宿主中的挂载前缀，访问根时进入 `/library/controls` |
| 页面 `id` / `path` | `icons` / `icons` | 子应用命名路由为 `icons`，相对路径拼成宿主 `/library/icons` 或本地独立 `/icons` |
| 宿主页面键 | `prism-library:icons` | 命名路由、菜单高亮和标签的稳定标识，不随翻译变化 |

## 路由如何上线与撤销

[宿主 Router](../prism-host/src/router/index.ts)使用 `createWebHistory()`，区分大小写。初始路由包括 `/login`（独立命名视图）、`/`（Host 首页）和全局兜底。登录页和 Host 首页可以探测来源，Qiankun 仅在已确认的授权应用路由上挂载业务视图。

`arch` 模式另有[Host 内置目录](../prism-host/src/modules/native.ts)：用户管理保留 `/system/users` 和页面键 `prism-system:users`。注册器根据 `kind` 将内置页映射到 Host 的懒加载视图，只将微应用页交给加载容器。内置页不等待远程发现，也不受业务子应用离线影响；首次同步即注册已授权的内置路由。`/system` 前缀及 `prism-system` 名称不能再被远程来源占用。

首次守卫只等待[会话恢复](./architecture.md#登录与会话)。模块发现要等路由就绪后才启动，不能在守卫中等待发现完成。[模块目录](../prism-host/src/modules/index.ts)保留两份结果：`onlineModules` 用于区分在线但无权的页面和离线来源，`modules` 仅包含当前用户获准访问的在线页面。权限未加载时后者为空。

[注册器](../prism-host/src/router/registration.ts) 在发现结果或用户权限变化时同步授权目录，按应用保存 `router.addRoute()` 返回的移除函数：

- 多页应用用 `${name}:${id}` 作为页面键、权限码和命名子记录的名称。`prism-library:demo` 额外授权组件库全部演示页。父记录 `basePath` 默认重定向到 `defaultId` 对应的页；该页无权时选首个授权页，无授权页则不注册模块。
- 无 `catalog` 的单页应用以模块名作为权限码和页面键，只注册一条 `${basePath}/:pathMatch(.*)*`，视图由子应用根组件渲染。
- [授权判断](../prism-host/src/modules/access.ts)先用原始在线目录识别已知但无权的路径。此时保留 URL、提示无权并提供返回 Host 首页的入口。获授权模块中未知的子路径回到该模块默认页。
- 挂载前再次核对 `meta.moduleName`、页面键和路径。只替换离线、注册信息或授权页面变化的模块；未变模块保持引用，既不重建路由，也不重复 `loadMicroApp`。
- 增删记录不会自动匹配当前 URL。同步后重新 `resolve(current.fullPath)`，若末级记录变化，用 `replace` 在原地址重匹配。Host 首页保持 `/`，应用卡片和最近访问随授权目录更新。会话结束时由宿主统一返回登录页。

例如当前地址是 `/library/input?from=search#api`，组件库离线时宿主卸载实例并撤下入口，原地址仍显示离线提示。下一轮发现或手动检测恢复后，路由重新匹配，自动打开该页。未知或停用的前缀不属于等待恢复的来源。隐藏入口不等于授权，数据权限由后端校验。

## 页面和分组

子应用在 `src/catalog.ts` 导出 `as const satisfies PageCatalog` 的纯数据，供 Vite 发布和本地 Router 共用。`version: 1` 位于注册 JSON 顶层，不在 `catalog` 内。不要把组件、加载函数、Router 或带副作用的入口放入注册信息。

- [工作台](../prism-workbench/src/catalog.ts)：`home`（默认）、`schedule`、`hello`、`about`。
- [数据看板](../prism-analytics/src/catalog.ts)：`overview`（默认）、`reports`。
- [任务清单](../prism-tasks/src/catalog.ts)：`list`（默认）、`board`。以上三个应用通过 [PageShell](../../packages/micro/src/page-shell.vue) 在独立运行时按页面顺序显示导航，使用宿主导航桥时则隐藏本地导航。
- [组件库](../prism-library/src/catalog.ts)提供 `controls`（默认）和 `icons` 两个直属页，35 个详情页归入 `basics`、`fields`、`feedback`、`data`、`navigation`、`process` 六组。`templates` 组的 [8 个企业模板](./component-architecture.md#企业页面模板)各自拥有页面与懒加载器，如独立 `/template-crud` 对应宿主 `/library/template-crud`。分组不进入 URL，同一组件的多个场景仍共享详情页。模板与其他页面一样使用宿主授权目录，不接收组件详情的预览参数。

[PageCatalog 与 pageSections](../../packages/micro/src/registration.ts) 约定：`pages` 中的 `id` 和静态相对 `path` 分别唯一，`defaultId` 指向已有页。`groups` 可选，组 ID 在组内列表唯一；页面用 `group` 引用组 ID，省略即直属。每个页面和组提供非空 `title`，可补 `titleEn`、`icon`、`order`。不支持动态参数或页面别名。直属页先显示，随后按组及组内页面的 `order` 升序排列，缺省 0，同序按声明位置，空组不显示。非法目录会使该来源本轮注册失败。

[侧栏](../prism-host/src/components/sidebar-menu.vue)和[组件库独立导航](../prism-library/src/app.vue)复用相同分组规则。宿主的[页面搜索](../prism-host/src/components/page-search.vue)只在授权目录中按应用、组、页的中英文名称和路径匹配，多个词取交集；Ctrl / ⌘ + K 打开，方向键选择，回车跳转，Esc 退出。工作台通过 `host.onModulesChange` 更新可访问的快捷入口。

## 共享路由工厂

多页应用从 [@prism/micro/router](../../packages/micro/src/router.ts) 导入 `createPageRouter`。`views` 的键由目录中的页面 ID 推导；加载器返回含 `default` 组件的模块，不单独取出 `default`。例如[工作台的视图映射](../prism-workbench/src/router/index.ts)：

```typescript
import type { MicroContext } from '@prism/micro';
import { createPageRouter } from '@prism/micro/router';
import { createWebHistory } from 'vue-router';
import { workbench } from '../catalog';

/** 每次挂载创建独立路由；测试可传入内存历史。 */
export function createAppRouter(context: MicroContext, createHistory = createWebHistory) {
    return createPageRouter(
        context,
        workbench,
        {
            home: () => import('@/pages/home/index.vue'),
            schedule: () => import('@/pages/schedule/index.vue'),
            hello: () => import('@/pages/hello/index.vue'),
            about: () => import('@/pages/about/index.vue'),
        },
        createHistory,
    );
}
```

| 场景 | History | 路由记录与菜单 |
| --- | --- | --- |
| 独立站点部署于 `/tools/` | `createWebHistory(basePath)`，适配器从 `BASE_URL` 提取 `/tools/` | 父记录 `/`，子记录 `icons`，链接 `/tools/icons`；本地渲染菜单 |
| 嵌入宿主，使用导航桥 | `createMemoryHistory()` | 父记录 `/library`，子记录 `icons`，完整地址 `/library/icons`；宿主渲染菜单 |
| 无目录的单页模块 | 无需 Router | `createMicroApp(App)`，仅模块入口 |

工厂返回带 `dispose()` 的 Router 实例。[每次挂载](../prism-workbench/src/main.ts)时新建实例，`app.use(router)` 后从 `setup` 返回 `router.dispose`，卸载时只释放一次导航订阅和历史监听，重复调用无操作。空子路径与模块内兜底都跳转到 `catalog.defaultId`。页面间使用 `<router-link :to="{ name: 'about' }">`，不硬编码部署目录。

## 一次点击只产生一条历史记录

宿主只为有目录的应用注入 [host.navigation](../prism-host/src/router/navigation.ts)。[PageNavigation](../../packages/micro/src/index.ts) 传递的是带宿主前缀、查询串和锚点的完整站内地址，不是 Vue Ref、Router 或组件实例。

```typescript
interface PageNavigation {
    version: 1;
    current(): string | undefined;
    navigate(fullPath: string, replace?: boolean): void;
    subscribe(listener: (fullPath: string) => void): () => void;
}
```

1. **首屏**：工厂在安装 Router 前从 `current()` 读取本模块已确认的深链，用内存历史的 `replace` 初始化，避免先渲染默认页。模块未激活时 `current()` 返回 `undefined`。
2. **子页面发起跳转**：若目标尚未被宿主确认，子路由守卫调用 `navigate(to.fullPath)`，取消本次本地跳转。宿主只接受当前有效实例发起的、已授权的同模块页面路径，可带查询和锚点；默认 `push`，显式调用 `host.navigation.navigate(fullPath, true)` 时才替换当前历史。跨模块使用 `host.openModule(name)`，目标也须在授权目录内。
3. **宿主确认**：菜单、标签、搜索、子页请求和浏览器前进后退均由宿主处理。`subscribe` 通过 `afterEach` 只通知成功的同模块导航，子 Router 用 `replace` 同步已确认地址，不再回推。同模块正常换页不重挂载；旧实例在切换、撤权或卸载期间不能继续发起导航。

## 标签与页面缓存

- Host 首页始终显示在标签栏首位。最近访问只记录已匹配的授权页面键（包括 Host 内置页），最多保留五项，从当前可用的授权目录生成链接，退出或切换账号时清除。
- [标签 Store](../prism-host/src/stores/tabs.ts)在已登录且首轮探测完成后按授权目录恢复 `sessionStorage` 的 `prism:tabs`。匿名或首轮探测尚未完成时不写入；退出和会话过期同步清理内存标签及缓存。[恢复逻辑](../prism-host/src/router/tabs.ts)核对页面键和路径、去重，过滤失效、离线或无权项；标题、图标取当前目录。无有效记录时仅恢复授权目录中标记为 `pinned` 的页面。每页一个标签，查询或锚点变化只更新 `fullPath`。
- 固定项不参与批量关闭，但离线或撤权时一样会被移除。关闭活动页时优先切到右邻，其次左邻，再回首页。授权目录变化时重新校验标签，已打开的标签不保证应用实例常驻。
- [PageOutlet](../../packages/micro/src/page-outlet.vue) 为每个页面建立独立的 `KeepAlive`，按 `页面 ID:版本号` 区分。不同 ID 即便共用一个视图也不共用草稿；同 ID 的查询串或锚点变化不重建实例。关闭或局部刷新通过 `invalidatePage` → `host.onInvalidate` 传递不含查询和锚点的公开绝对路径，仅更新目标页的版本，保留地址、历史和其他页的输入。单页应用只重建根视图。局部刷新不重建 Pinia，只有应用整体卸载时才释放本次 Store。
- Host 用户管理不缓存账号列表或编辑草稿，离开时取消读取并卸载表单。局部刷新通过同一 `invalidatePage` 更新该 Host 视图的版本，重新读取列表，不重载整个宿主。旧页面键继续用于收藏、最近访问和标签，恢复时仍按当前授权目录校验。
- 缓存仅在本次挂载内有效。跨应用、离线、当前模块注册信息或授权页面变化、会话结束时，宿主卸载原实例并销毁缓存。仅操作权限改变时，子应用通过会话订阅更新写入口和交互状态，操作执行前再次校验权限。

## 登录回跳与旧地址

未登录访问深链或会话过期时，宿主带 `redirect` 进入 `/login`，主动退出不附带回跳目标。[回跳校验](../prism-host/src/router/auth.ts)只判断站内地址是否属于启用来源，拒绝外部地址、相似前缀和已停用来源，无效目标回 `/`。已登录时守卫也会规范化旧地址，使用 `replace` 保留查询和锚点。

**地址合法不代表已授权。** 回跳不等待探测结束，目标离线时保留原地址；探测完成后仍需按当前会话授权。比如 `reader` 登录后回到 `/tasks/board` 会显示无权提示，不会挂载看板或强制改写到列表。

[旧链接转换](./architecture.md#应用改名与旧链接)覆盖 `/workbench/controls`、`/workbench/icons` 及 `/app/mortal-sub-demo01` 下同名两页，分别迁往 `/library/controls`、`/library/icons`。恢复旧标签时，仅当原 `prism-workbench:controls` 或 `prism-workbench:icons` 与对应工作台路径一致才改为组件库键和路径，随后照常校验页面是否在线且获授权。

回归时分别刷新独立子目录和宿主深链，试一次“运行信息 → 任务清单 → 后退 → 前进”，比较地址、标题和菜单。再在两个控件页分别输入内容，只刷新其一，核对另一页仍保留输入。部署和回滚要同步注册文件、HTML 与视图分包，见[发布步骤](./deployment.md#构建与发布)。

新增模板可沿用[独立基址断言](../prism-workbench/tests/router.test.ts)、[宿主内存历史](../prism-host/tests/discovery.test.ts)和[浏览器工作区回归](../../tests/e2e/workspace.spec.ts)：按页名解析两种地址，确认前进后退保留查询与锚点，再验证仅刷新本页。跨应用切换由宿主挂载作用域退订并中止请求，不等子应用完成卸载；[生产切换回归](../../tests/e2e/production.perf.ts)验证迟到结果、订阅和旧根均已清理。
