# PrismDataGrid 接入指南

[组件架构](./component-architecture.md) · [表单与编辑器](./forms-and-controls.md) · [开发计划](./development-plan.md)

表格、列组件、`createQuery`、`runGridQuery` 和[公共类型](../../packages/ui/src/grid/core/types.ts)均从 [@prism/ui](../../packages/ui/src/index.ts) 导入。工作区应用已通过微应用适配器安装主题和国际化；自行创建 Vue 应用时请先完成[入口初始化](./component-architecture.md#在页面使用控件)。无需启动组件库服务或安装其他表格运行时。

在[独立组件库](http://localhost:3104/data-grid)或[宿主组件库](http://localhost:3100/library/data-grid)试用以下五个场景，展开或复制完整 Vue 源码：

| 示例源码 | 建议操作 |
| --- | --- |
| [销售订单](../prism-library/src/examples/demos/data-grid-demo.vue) | Shift 多列排序、跨页勾选、比较本页和全集汇总、调整列并导出 CSV |
| [团队工时](../prism-library/src/examples/demos/data-grid-group-demo.vue) | 查看声明式列，搜索分组字段、折叠分组和展开任务详情 |
| [库存维护](../prism-library/src/examples/demos/data-grid-edit-demo.vue) | 切换四种模式，尝试错误 SKU、负库存、取消和提交 |
| [远程运单](../prism-library/src/examples/demos/data-grid-remote-demo.vue) | 模拟慢请求、失败重试和连续搜索；数据来自本地模拟适配器 |
| [设备清单](../prism-library/src/examples/demos/data-grid-virtual-demo.vue) | 在 5 万行中按键定位，检查首行、中间行与末行 |

## 两个入口，一个列模型

一个表格只选一种列来源：`columns` 数组或默认插槽内的 `<prism-data-grid-column>`。两者均生成同一个只读列描述列表；同时提供时报告配置错误，不做隐式覆盖。列组件只声明元数据，不渲染第二张表。两种用法都支持具名插槽。

- `rowKey` 必填，传稳定字段名或取键函数。键值是字符串或有限数字，`0` 有效，`1` 与 `'1'` 不同。重复或缺失的键会报错。不要用页内下标；选择、展开、草稿和定位都依赖行键。
- 列必须有非空且唯一的 `id` 和显示用的 `title`。用 `id` 引用排序、筛选、布局和汇总，切换语言只改 `title`。用 `v-if` 移除列时同步移除查询和汇总对它的引用；只想暂时隐藏可改 `visible`。
- 字段列用 `field` 绑定直接属性，`format(value, row)` 的值类型跟随字段。计算列用 `value(row)` 返回字符串、数字、布尔值或 `null`，不能同时设 `field`。`format` 只改变显示，搜索、排序、汇总和 CSV 读取原值。操作列只提供 `cellSlot`，不参与查询或导出。
- 用 `sortable`、`searchable`、`filterable` 分别开启排序、全局搜索和表头筛选。用 `align` 控制对齐，`resizable: false`、`reorderable: false`、`exportable: false` 分别禁止调宽、重排和导出。

### 配置式用法

下面是可直接放入业务页面的本地编辑示例。修改任务名或完成状态，保存后通过 `v-model:rows` 接收新数组。

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { PrismDataGrid, createQuery, useI18n, type GridColumn, type RowKey } from '@prism/ui';

type TaskRow = { id: number; title: string; done: boolean };
const { locale } = useI18n();
const label = (zh: string, en: string) => (locale.value === 'en' ? en : zh);
const rows = ref<TaskRow[]>([
    { id: 1, title: '评审工作台新版设计稿', done: false },
    { id: 2, title: '核对发布清单', done: true },
]);
const columns = computed<GridColumn<TaskRow>[]>(() => [
    { id: 'title', field: 'title', title: label('任务名称', 'Task'), searchable: true, sortable: true, required: true },
    { id: 'status', field: 'done', title: label('状态', 'Status'), editor: 'checkbox', cellSlot: 'status', width: 120 },
]);
const query = ref(createQuery());
const selectedKeys = ref<RowKey[]>([]);
</script>

<template>
    <prism-data-grid
        v-model:rows="rows"
        v-model:query="query"
        v-model:selected-keys="selectedKeys"
        row-key="id"
        :columns="columns"
        selection="multiple"
        :editing="{ mode: 'row', allowUpdate: true }"
        allow-export
    >
        <template #status="{ value }">{{ value ? label('已完成', 'Done') : label('待处理', 'Open') }}</template>
    </prism-data-grid>
</template>
```

### 声明式用法

在上例的 `@prism/ui` 导入中增加 `PrismDataGridColumn`，移除 `columns`、`computed` 和 `GridColumn`，用以下模板替换配置式模板。列支持 `v-if`、`v-for` 和布尔简写，顺序由声明和列布局决定。

```vue
<template>
    <prism-data-grid
        v-model:rows="rows"
        v-model:query="query"
        v-model:selected-keys="selectedKeys"
        row-key="id"
        selection="multiple"
        :editing="{ mode: 'row', allowUpdate: true }"
        allow-export
    >
        <prism-data-grid-column id="title" field="title" :title="label('任务名称', 'Task')" searchable sortable required />
        <prism-data-grid-column id="status" field="done" :title="label('状态', 'Status')" editor="checkbox" cell-slot="status" :width="120" />
        <template #status="{ value }">{{ value ? label('已完成', 'Done') : label('待处理', 'Open') }}</template>
    </prism-data-grid>
</template>
```

## 数据源与查询

数据源二选一：`rows` 传完整本地数据；`load` 接管远程查询。禁止把远程的一页当作本地全集再次过滤、排序或分页。可序列化查询使用列 ID，不传 Vue 对象、比较函数、SQL 或模板。业务层将列 ID 映射到后端允许的查询字段，约定的协议不是已经存在的 `prism-arch` 接口。

例如，给上例的 `query.value` 赋值，查询标题包含“评审”的未完成任务，并给表格增加 `:summaries="summaries"`：

```typescript
import type { SummarySpec } from '@prism/ui';

query.value = createQuery({
    search: '评审',
    filter: { column: 'status', op: 'eq', value: false },
    sort: [{ column: 'title', direction: 'asc' }],
});
const summaries: SummarySpec[] = [{ id: 'matched', column: 'title', op: 'count', scope: 'filtered' }];
```

`GridFilter` 支持 `eq`、`ne`、`gt`、`gte`、`lt`、`lte`、`contains`（`value`），`in`、`between`（`values`），`isNull`（无参数），以及 `{ op: 'and' | 'or', items: [...] }` 嵌套条件。表头只修改对应列的顶层包含条件，复杂 OR 子树由业务页维护。

`query`、`selectedKeys`、`expandedKeys`、`columnState` 不传时由表格管理。传入后即为受控模型；只传属性而不接收 `update:*` 不会应用新的值。用 `v-model` 双向绑定，或在事件处理器中校验后回传。`defaultQuery` 只用于非受控初始化。

| 属性与模型 | 行为 |
| --- | --- |
| `v-model:query` / `defaultQuery` | 缺省 `{ page: 1, pageSize: 20, search: '', sort: [], groupBy: [] }`。页码从 1 开始，页容量为正整数。受控模式等待父级回传后再请求。 |
| `pageSizes`、`paging` | 默认 `[10, 20, 50, 100]`、`true`。本地可关闭分页；远程首版要求分页，不能用极大 `pageSize` 模拟全量。 |
| `summaries` | 默认空数组。按 `id` 关联结果，不能把单页均值再取平均作为总体均值。 |
| `selection`、`v-model:selected-keys` | 默认 `none`、`[]`；可选 `single`、`multiple`。键与行对象分开存储。 |
| `v-model:column-state` | `[{ id, visible, width, fixed }]` 数组的顺序即显示顺序，缺省从列声明初始化。持久化由应用按用户、表格、列版本隔离。 |
| `editing`、`save` | 默认不可编辑。远程编辑必须传 `save`，本地可省略，见[编辑与提交](#编辑与提交)。 |
| `v-model:expanded-keys`、`virtual` | 默认不展开详情。不传 `virtual` 即关闭虚拟窗口，启用时传 `GridVirtual` 对象。 |

### 本地流水线

组件会校验行键。也可单独调用 `runGridQuery(rows, columns, request, paging = true)` 复用查询逻辑。结果包含 `rows`（本页）、`filtered`（排序后的匹配全集）、`total`、`page`、`groups` 和 `summaries`。`GridGroup.start`、`end` 是本页内左闭右开的行区间。

1. 按列 ID 解析查询，不在原始数组上排序，不修改外部对象。
2. 仅对可搜索列做规范化文本匹配，列间为 OR；全局搜索与列过滤为 AND。列过滤用有类型的表达式树，空条件移除。区分空串、空值、`0`、`false`；`between` 包含端点。日期由适配器统一成同一可比较格式。
3. 先按分组字段，再按 `sort` 顺序稳定排序。普通点击切换升序、降序、取消；Shift 追加或修改次序，显示优先级。数值按数值比较，空值始终最后，相等时保持输入顺序；远程使用稳定唯一键作为最终排序条件。
4. 对过滤后的所有叶子行计算 `total` 和 `filtered` 汇总；按完整分组路径计算组汇总。`count` 计行数，其余忽略空值；数值 `sum/avg` 拒绝非数值，空集 `count/sum` 为 0，其余为 `null`。
5. 按叶子行分页、计算 `page` 汇总，再插入组头、详情、折叠状态，最后截取可视窗口。组头和详情不占分页名额；跨页重复组头明确显示续组。折叠不改变 `total` 或汇总。

搜索、过滤、排序、分组、页容量改变时一次性重置到第 1 页，避免发出“旧页 + 新条件”请求；纯布局、选择和切换主题不触发查询。删除最后一页最后一条时回到有效尾页，空集保留第 1 页。

### 远程加载与错误

把本地示例的 `v-model:rows` 替换为 `:load="load"`，只读时移除 `editing`。`GridLoad<TaskRow>` 接收 `(request: GridRequest, signal: AbortSignal)` 并返回 `Promise<GridResult<TaskRow>>`。将 `signal` 传到请求客户端，保持 `load` 函数引用稳定。上面的查询对应以下请求和响应：

```json
{
    "query": {
        "page": 1,
        "pageSize": 20,
        "search": "评审",
        "filter": { "column": "status", "op": "eq", "value": false },
        "sort": [{ "column": "title", "direction": "asc" }],
        "groupBy": []
    },
    "searchColumns": ["title"],
    "summaries": [{ "id": "matched", "column": "title", "op": "count", "scope": "filtered" }]
}
```

```json
{
    "rows": [{ "id": 1, "title": "评审工作台新版设计稿", "done": false }],
    "total": 1,
    "summaries": { "matched": 1 }
}
```

- `total` 是过滤后、分页前的非负整数。服务端返回按页码和页容量计算的准确行数，以及按汇总 ID 索引的 `filtered` 结果。表格检查页长和行键，自行计算 `page` 汇总。不支持远程分组或 `group` 汇总。
- 搜索防抖 250ms，Enter 立即提交。新请求清空旧结果并中止上一次读取；已取消的响应和错误不会回写。缓存页停用或组件卸载时取消读取。
- 加载失败显示重试入口，不等同于空结果。`reload()` 使用当前确认的查询重读，不会重新提交编辑。
- 总数缩减导致页码越界时，服务端返回空 `rows`、真实 `total` 及所需汇总。表格请求校正到有效尾页，最多补查一次。受控父级需及时接收新页码；拒绝纠正或补查仍越界时显示错误并允许重试。

### 查询表单与未知总数

- [组合示例](../prism-library/src/examples/demos/paged-query-demo.vue)将输入草稿留在 `PrismForm`，翻页和排序只用上次提交的条件。`submit` 用 `applyGridFilters(query, { search, filter })` 替换完整筛选快照，保留 `0`、`false` 等有效条件；`reset` 调用 `applyGridFilters(query)`。该函数只生成查询，从第一页开始并保留页大小、排序和分组。一次更新查询即可触发读取；快照未变不重查，失败可用 `reload()` 重试原页，不要在提交时同时调用它。
- 只有 `{ items, hasMore }` 时改用 [usePagedQuery](../../packages/ui/src/foundation/paged-query.ts)，不要将当前页长度当作 `total`。调用 `loadPage(1)` 首读，加载器接收 `{ page, pageSize, skip }` 和 `AbortSignal`；页码从 1 开始，`skip` 为零基偏移量。将 `items` 交给 `:rows`、设置 `:paging="false"`，外部上一页调用 `loadPage(page - 1)`，下一页调用 `nextPage()`。不要在这批行上做全目录检索、汇总或导出。
- 常规翻页在新响应通过校验前保留旧页；`failure.page` 记录失败目标，`retry()` 重读该页。空末页最多往前补查一次，仍越界则报告错误。`cancel()` 中止，`clear()` 还会清空已读数据；更换来源、筛选条件或撤权时先清空。缓存停用时中止并记住未完成的页码，重新激活才恢复读取。`appendBy` 是供选项顺序追加使用的独立模式，不用于表格回退。
- 参见[用户管理](../prism-host/src/pages/users/index.vue)的 `skip/take` 适配和[可运行分页示例](http://localhost:3104/paged-query)。用户详情仅显示当前行快照。已知总数的 `GridLoad`、跨页勾选和编辑协议不变。
- [高级查询 F7-02](./frontend-tasks.md#f7-02-高级查询--template-query)沿用已提交快照与草稿分离。[左树右表 F7-03](./frontend-tasks.md#f7-03-左树右表--template-tree-grid)用存储节点的原始完整路径作为业务条件，而不是搜索词、显示名称或叶子键。真正换源时，由页面清理受控选择并回到首页：已知总数时同步更新 `load` 引用或已提交条件（见[跨页示例](../prism-library/src/examples/demos/paged-query-selection-demo.vue)）；未知总数时先 `clear()`，再按新条件 `loadPage(1)`，只显示实际页码及上一页、下一页，不显示总页数或末页跳转。

## 选择与列布局

- 单选最多一个键。多选表头仅全选本页可选叶子行，部分选中显示半选。`isRowSelectable(row)` 决定能否选择；点击编辑器、操作按钮或展开图标不冒泡选择整行。
- 翻页或排序保留显式选择，搜索或过滤变化默认清空。刷新时不能仅因远程本页缺行就移除其他页的键；确认删除、切换业务数据源时才清理相应选择。批量操作使用键而非本页行对象。
- 有草稿、加载中或保存中时，行选择、表头全选与清空选择按钮暂停操作。表头不提供跨页全选全部匹配项。
- `visible: false` 隐藏列但不自动清空已生效的筛选，工具栏提示隐藏条件并可一键移除。列选择器至少保留一个可见数据列。恢复布局时忽略已删除列，新增列按配置补入，宽度限制在最小和最大值之间。
- `columnChooser` 默认开启。拖动分隔条结束时提交宽度，也可聚焦后按左右键每次调整 10px。列只在同一固定分区内移动。`fixed: 'left'` 或 `'right'` 指定固定位置；持久化时保留 `null` 表示取消固定，省略则继承列声明。固定区之外的可用宽度不超过 100px 时自动取消吸附，横向滚动限制在表格容器内。

## 编辑与提交

`editing` 形如 `{ mode: 'row', allowAdd: true, allowUpdate: true, allowDelete: false }`。各操作默认关闭。`createRow()` 提供新增初值，`addRow(seed)` 传入的同名字段优先。既有行不能变更主键；计算列、操作列及 `editable: false` 的列不可写。

- **本地编辑**：用 `v-model:rows` 接收新数组，不直接修改传入的行。省略 `save` 时由表格合并变更；新增行必须提供唯一键，例如在 `createRow()` 中分配。若需持久化，可传 `save` 并用返回的正式记录回填。
- **远程编辑**：必须同时提供 `load` 和 `save`。一次提交一个变更集，把 `signal` 传给请求客户端。成功后重新读取当前页；重读失败仅重试读取。服务端负责事务和版本冲突检查，客户端取消等待不代表服务端已回滚。只模拟等待的本地 `save` 可通过 `localGridSaveResult(changes)` 转换已校验的变更；新增项须已具备完整字段和本地唯一主键，不能用它伪造服务端保存成功。
- **列校验**：内置编辑器为 `text`（默认）、`number`、`checkbox`。`required` 不把 `0`、`false` 当空值。`validate(value, draft)` 同步返回错误文案或 `undefined`；跨字段校验可读取当前行草稿。使用 `#editor` 替换编辑器时通过 `setValue` 写入。

```typescript
type GridChange<T> =
    | { type: 'insert'; clientId: string; draft: Partial<T> }
    | { type: 'update'; key: RowKey; original: Readonly<T>; patch: Partial<T> }
    | { type: 'remove'; key: RowKey; original: Readonly<T> };
type SaveResult<T> =
    | { ok: true; inserted: readonly { clientId: string; row: T }[]; updated: readonly T[]; removed: readonly RowKey[] }
    | { ok: false; issues: readonly { changeIndex: number; field?: FieldName<T>; message: string }[] };
type GridSave<T> = (changes: readonly GridChange<T>[], signal: AbortSignal) => Promise<SaveResult<T>>;
```

| 模式 | 编辑范围 | 提交与取消 |
| --- | --- | --- |
| `popup` | 在 Ant `Modal` 中编辑一行，聚焦首个可用输入项 | 保存校验整行，失败定位错误；主动关闭或取消丢弃草稿并回焦触发器，保存时阻止关闭。缓存停用则隐藏弹窗、中止在途保存并保留草稿，恢复时不自动重提 |
| `row` | 同一行多个编辑器 | 一次保存整行；切换待编辑行前确认是否放弃原草稿 |
| `cell` | 双击可编辑单元格，或调用 `startEdit(key, columnId)` | 默认编辑器 Enter 保存，Escape 撤销；不依赖失焦或 Tab 自动提交 |
| `batch` | 多行草稿和删除标记 | 显式保存全部或撤销；提交前校验所有受影响行 |

新增草稿用 `clientId` 关联返回记录。同一行的更新合并为补丁；恢复原值后移除对应字段，空补丁不提交。删除需要确认，批量模式中更新后删除只保留删除。提交期间冻结快照并阻止重复保存。

失败时保留草稿；`changeIndex` 从 0 开始，指向本次提交的变更集而非表格行号。`field` 填模型字段名而非列 ID。表格尝试显示并聚焦首个错误字段。业务端可用 `save-error` 统一处理冲突。表格内切换查询、分页或刷新前会确认是否放弃草稿；路由离开和卸载保护仍由业务页面负责。

## 分组、主从与虚拟滚动

| 组合 | 约束与降级 |
| --- | --- |
| 本地分组 + 分页 | `groupable` 显示单列分组选择器。多级分组用 `query.groupBy`，例如 `[{ column: 'status', direction: 'asc' }]`。按列 ID 和类型化值的完整路径折叠，组头不参与编辑和选择。 |
| 主从详情 | 提供 `#detail="{ row, key }"` 即显示展开按钮，可用 `v-model:expanded-keys` 控制。详情接口的加载、取消和去重由业务页实现。 |
| 定高虚拟滚动 | 本地全集示例：`:paging="false" :virtual="{ height: 600, rowHeight: 40, overscan: 5 }"`。`height` 是数据行可视高度，不含吸顶表头、边框和横向滚动条。两项高度均为正数，单位 px；上下缓冲默认各 4 行。示例对齐时可见 15 行，部分滚动时含缓冲最多渲染 26 条数据行（不计表头、占位行），不替代远程分页。 |
| 虚拟滚动 + 分组、详情或编辑 | 任一组合都会提示并回退为普通分页，即使传入 `:paging="false"`。需要变高内容时直接省略 `virtual`。 |

## 导出

用 `allow-export` 开启工具栏导出，或在开启后调用 `exportData({ scope: 'page', columns: ['title', 'status'] })`。`format` 可省略，目前仅支持 `csv`。`columns` 按 ID 限定范围，仍按布局顺序输出可见且允许导出的字段列和计算列。加载、保存、读取失败、有草稿、没有数据或无可导出列时不可导出。

| `scope` | 本地 | 远程 |
| --- | --- | --- |
| `page` | 本页全部叶子行，不限可视窗口 | 已成功加载的整页 |
| `filtered` | 当前搜索、过滤、排序后的全集，不分页 | 不支持 |
| `selected` | 按查询顺序导出已选行，可跨页 | 仅当所有已选键均在本页时可用，不静默导出子集 |

下载文件名 `prism-grid.csv`，使用 UTF-8 BOM 和 CRLF，转义引号、分隔符和换行，给可能被识别为公式的文本加前缀，保留真实负数。触发下载后释放临时 URL。XLSX、远程全量导出和远程跨页选择导出尚未提供。

## 事件、插槽与方法

| 接口 | 用途 |
| --- | --- |
| `update:query`、`update:selectedKeys`、`update:columnState`、`update:expandedKeys`、`update:rows` | 发出新的受控状态；同步外部值不再触发同一更新 |
| `row-click({ row, key })`、`selection-change({ keys, added, removed })` | 行操作与键差异通知 |
| `load-start(request)`、`loaded(result)`、`load-error(error)` | 仅当前请求报告终态；取消不是失败 |
| `edit-start(change)`、`edit-cancel()`、`saved(result)`、`save-error(issues)`、`export-error(error)` | 生命周期通知。不要在 `saved` 中重复调用保存接口 |
| 默认插槽、`#toolbar`、`#header` | 默认插槽只放声明式列；工具栏提供 `{ query, selectedKeys, reload }`，表头提供 `{ column }` |
| `#cell`、列专用插槽 | `{ row, key, column, value, text }`，`cellSlot` 指定的具名插槽优先，`text` 为展示文字 |
| `#editor` | `{ column, draft, value, disabled, error, setValue }`，`error` 为当前字段错误 |
| `#detail`、`#summary` | 详情提供 `{ row, key }`，汇总提供 `{ summaries, total }` |
| `#loading`、`#empty`、`#error` | 加载和空状态无参数，错误插槽提供 `{ error, retry }` |
| `reload()`、`clearFilters()`、`clearSelection()`、`resetColumns()` | 重读远程页、清空搜索与过滤、清空选择、恢复列布局 |
| `startEdit(key, columnId?)`、`addRow(seed?)`、`removeRow(key)`、`saveChanges()`、`cancelChanges()` | 通过组件引用操作草稿；`saveChanges()` 返回 `Promise<boolean>` |
| `hasDraft`、`isSaving` | 通过组件引用读取草稿和保存状态；外部切换模式前据此保护草稿，确认放弃后调用 `cancelChanges()`。 |
| `scrollToKey(key)` | 返回 `Promise<boolean>`。本地可自动翻页定位，已有草稿时拒绝跨页；远程只查已加载页 |
| `exportData(options)` | 同步返回 `boolean`，失败触发 `export-error` |

完整双语 API 见[表格示例页](http://localhost:3104/data-grid)。验收样本和性能目标见[性能与回归](./development-plan.md#性能与回归)。
