# 基础控件 API 与表单设计

[组件架构](./component-architecture.md) · [DataGrid 编辑](./data-grid.md#编辑与提交) · [分期验收](./development-plan.md)

**当前可用**　[@prism/ui](../../packages/ui/src/index.ts) 提供配置式表单与[数据表格](./data-grid.md)。在[独立组件库](http://localhost:3104/controls)或[宿主组件库](http://localhost:3100/library/controls)查看 128 个交互示例、可复制的 Vue 源码和双语 API。

打开[独立表单页](http://localhost:3104/form)或[宿主表单页](http://localhost:3100/library/form)，可体验配置式新增、插槽编辑、联动加载、失败重试和表格增改。[示例数据](../prism-library/src/examples/demos/form-grid-demo.vue)只在本页内存中维护。

## 两种写法，一套字段机制

`PrismForm` 管理模型、校验、提交和焦点；`PrismFormItem` 管理标签、提示、错误及编辑器绑定。配置式适合批量生成的编辑页，自由组合适合有特殊布局和联动的页面。两种写法最终注册到**同一个表单实例**，不维护两套表单值。

### 字段与校验契约

以下为核心接口摘录。完整定义见[公共类型](../../packages/ui/src/form/core/types.ts)。模型使用普通对象、数组和原始值，为每条已注册路径提供初值。通过 `FormHandle<M>` 声明模板引用的类型。

```typescript
import type { Option } from '@prism/ui';

type FieldPath<M> = Extract<keyof M, string> | readonly [Extract<keyof M, string>, ...(string | number)[]];
type FieldValue<M, P> = P extends keyof M ? M[P]
    : P extends readonly [infer K, ...infer Rest]
        ? K extends keyof M
            ? Rest extends [] ? M[K] : FieldValue<NonNullable<M[K]>, Rest>
            : never
        : never;

type Trigger = 'change' | 'blur' | 'submit';
interface Rule<M, V> {
    trigger?: Trigger | readonly Trigger[];
    required?: boolean;
    message?: string;
    validate?: (value: V, model: Readonly<M>, signal: AbortSignal) =>
        true | string | Promise<true | string>;
}

type EditorSpec =
    | { kind: 'input' | 'textarea'; placeholder?: string; maxLength?: number }
    | { kind: 'number'; min?: number; max?: number; step?: number; precision?: number }
    | { kind: 'date'; min?: string; max?: string; range?: boolean }
    | { kind: 'checkbox' | 'switch' }
    | { kind: 'select' | 'treeSelect' | 'cascader'; options?: readonly Option[]; multiple?: boolean }
    | { kind: 'custom'; slot: string };

interface FormField<M, P extends FieldPath<M>> {
    path: P;
    label: string;
    editor: EditorSpec;
    rules?: readonly Rule<M, FieldValue<M, P>>[];
    dependsOn?: readonly FieldPath<M>[];
    visible?: (model: Readonly<M>) => boolean;
    disabled?: boolean | ((model: Readonly<M>) => boolean);
    readonly?: boolean;
    loadOptions?: (model: Readonly<M>, signal: AbortSignal) => Promise<readonly Option[]>;
    span?: number;
}

declare function fieldFor<M>(): <const P extends FieldPath<M>>(
    field: FormField<M, P> & ([FieldValue<M, P>] extends [never] ? never : unknown),
) => FormField<M, P>;
```

直接字段用 `'title'`；嵌套字段用 `['customer', 'address', 'city']`，数组用 `['lines', 0, 'quantity']`。字符串视为单个键，不拆分点号，不执行表达式。路径必须是模型允许的可写业务字段；`fieldFor` 提供字面量路径和值类型检查，动态配置进入注册表前另做运行时校验。统一把字符串和单段数组转成同一键，拒绝重复路径。动态行用稳定业务键跟踪，移动或删除时重建索引、清理旧校验和错误。

### 配置式示例

下面以[任务模型](../../packages/mock/src/tasks.ts)为例。页面传入数据并负责持久化。字段定义与提交方式可参考[配置示例](../prism-library/src/examples/demos/form-create-demo.vue)和[保存示例](../prism-library/src/examples/demos/form-validation-demo.vue)。

```typescript
import { ref } from 'vue';

import { Button as AButton, Input as AInput, Switch as ASwitch } from 'ant-design-vue';
import { fieldFor, type Rule, type SubmitAction } from '@prism/ui';

type TaskDraft = { title: string; done: boolean };
const task = ref<TaskDraft>({ title: '', done: false });
const saveTask: SubmitAction<TaskDraft> = async ({ model }) => ({ ...model, title: model.title.trim() });
const field = fieldFor<TaskDraft>();
const titleRules: Rule<TaskDraft, string>[] = [
    { required: true, message: '请填写任务名称' },
    { trigger: 'blur', validate: value => value.trim().length <= 80 || '最多输入 80 个字符' },
];
const fields = [
    field({ path: 'title', label: '任务名称', editor: { kind: 'input' }, rules: titleRules }),
    field({ path: 'done', label: '已完成', editor: { kind: 'switch' } }),
];
```

```vue
<template>
    <prism-form v-model="task" :fields="fields" :columns="2" :submit-action="saveTask">
        <template #actions="{ submitting, reset }">
            <a-button html-type="submit" :loading="submitting">保存</a-button>
            <a-button @click="reset()">重置</a-button>
        </template>
    </prism-form>
</template>
```

### 自由组合示例

同一页面改用下面的模板，不再传 `fields`。输入框和选择器使用 `control`（`value` / `update:value`），开关和复选框使用 `checkedControl`（`checked` / `update:checked`）。字段已提供更新与失焦处理和错误关联，无需再绑定 `v-model`。

```vue
<template>
    <prism-form v-model="task" :submit-action="saveTask">
        <prism-form-item path="title" label="任务名称" :rules="titleRules" v-slot="{ control }">
            <a-input v-bind="control" placeholder="例如：复核月报" />
        </prism-form-item>
        <prism-form-item path="done" label="已完成" v-slot="{ checkedControl }">
            <a-switch v-bind="checkedControl" />
        </prism-form-item>
        <a-button html-type="submit">保存</a-button>
    </prism-form>
</template>
```

混用时，配置字段按声明顺序先渲染，默认插槽补充其他字段。仅替换某个编辑器时用 `{ kind: 'custom', slot: 'owner' }` 和 `#owner="{ control, model, errors }"`，不重复注册。`#actions="{ submitting, reset, cancel, submit }"` 在字段后渲染。自由布局提供与视觉阅读顺序一致的 DOM 顺序。

## 表单接口

| 接口 | 默认值或行为 |
| --- | --- |
| `v-model`、`initialValues` | 外部模型为当前值；未传模型时必须提供完整初值。首次注册用 `initialValues` 或首次模型的独立快照作为重置基线。异步切换记录用 `reset(next)`，不要靠普通回填自动覆盖基线。 |
| `fields`、`columns`、`labelPosition` | 默认空配置、1 列、`top`；可选 `left`。`span` 默认为 1，超出列数取列数，容器宽度不超过 480px 时改为单列。 |
| `disabled`、`readonly`、`validateOn` | 默认均为 `false`、默认触发为 `blur` 和 `submit`。表单级限制优先，字段只能进一步限制。禁用阻止交互，表单整体只读或禁用时不提交。 |
| `submitAction` | 可选异步保存回调；返回规范化模型作为新基线。未提供时只发出校验通过的 `submit`，不宣称保存成功。 |
| 事件 | `update:modelValue(next)`、`field-change({ path, value, previous })`、`invalid(issues)`、`submit(payload)`、`success(saved)`、`submit-error(error)`、`reset(model)`、`cancel()`。有 `submitAction` 时 `submit` 只作通知，不在两处发请求。 |
| 方法 | `validate(paths?)`、`validateField(path)` 返回 `Promise<FieldIssue[]>`，空数组表示通过；`focus(path)` 返回是否成功聚焦；其余为 `clearErrors(paths?)`、`setErrors(issues)`、`reset(next?)`、`submit()`、`cancel()`。 |

```typescript
interface FieldIssue<M> {
    path?: FieldPath<M>;
    message: string;
    code?: string;
}
interface SubmitPayload<M> {
    model: Readonly<M>;
    activePaths: readonly FieldPath<M>[];
    dirtyPaths: readonly FieldPath<M>[];
}
type SubmitAction<M> = (payload: SubmitPayload<M>, signal: AbortSignal) => Promise<M>;
```

`model` 是完整快照，`activePaths` 是当前可提交的可见、启用且可编辑字段。保存适配器根据业务白名单和 `activePaths` 生成请求，不把隐藏值、计算列或系统字段整包提交。`dirtyPaths` 对比当前基线计算。无 `path` 的问题显示在操作区下方的表单摘要，避免数字输入失焦清错时移动正在点击的提交按钮；有路径的错误由对应项展示，服务端字段名由页面转换为表单路径。

## 联动、校验与提交

1. **更新**：输入时仅复制变更路径上的对象，保留无关分支；中文输入法组合期间不提前提交或搜索。`required` 拒绝空串、纯空白、空数组、`null` 和 `undefined`，不把 `false` 或 `0` 当作缺失。必须勾选时单独设置 `value === true` 规则。
2. **联动**：先重新计算 `dependsOn` 关联的可见性、禁用和选项，再校验。如“城市”依赖“省份”，变更后中止旧选项请求，新列表确认原值无效时才清空。加载中或失败时只回显旧值，不允许选择旧选项或提交；失败可重试，在途不重复发起。拒绝循环依赖。隐藏或注销字段保留值、清除错误并停止校验；如需清空由页面明确修改模型。
3. **校验**：交互时按规则 `trigger` 或表单默认触发器执行；提交时强制运行全部活动字段的规则。字段内必填、同步规则先行，失败即停；其余异步规则按声明顺序执行。跨字段规则读取同一快照，例如结束日不得早于开始日。不同字段可以并行。每个字段维护序号和取消信号，旧结果不覆盖新输入；网络异常不等于校验通过。
4. **提交**：原生提交和 `submit()` 走同一入口；阻止重复点击，校验期间快照变化则取消本次提交。失败展开相关区域并聚焦第一个可操作的错误字段，错误不只用红色表示。请求中锁定当前快照，成功后回填并更新基线；业务错误保留输入、映射字段提示，可修正重试。
5. **重置与取消**：`reset()` 恢复基线、清除脏状态及错误；`reset(next)` 同时替换基线。`cancel()` 停止等待、恢复基线并通知父级；卸载只清理，不再向已销毁实例回写。中止客户端等待不代表服务端事务已回滚，结果未知时重新读取记录。

**动态字段配置**：注册或注销字段会使旧校验与提交失效。规则、依赖、可见性、禁用、只读或选项加载器变化时，同样取消旧任务并清除旧字段错误；旧异步结果不会按新配置回写。替换或移除 `loadOptions` 会中止旧选项请求，移除时还会清理动态选项缓存，恢复编辑器的静态选项。标签、提示和布局调整不直接触发这类行为失效。回归结果见[任务 A 验收记录](./parallel-a-forms.md#前端验收记录)。

**与表格的关系**　[表格编辑](./data-grid.md#编辑与提交)独立管理行草稿、字段校验和批量提交。弹窗表单在表格外编辑一条独立草稿，保存后按稳定行键更新列表。示例中的优先级通过 `#priority` 插槽绑定单选组。

### 受控树与懒加载

[树形示例](http://localhost:3104/tree)直接渲染 Ant `Tree`。在 `setup` 内向 `useTreeState` 传入响应式 `options` 和 `checkedPaths`，同级键唯一；完整路径区分不同父项下的同名节点及数字、字符串键。绑定 `treeData`、`checkedKeys` 并启用 `check-strictly`，由页面决定是否回填 `toggle(key)` 返回的路径。`linked` 只联动已知且可用的节点，半选不作为授予结果。

`loadChildren(option, signal)` 只读取当前分支，转发取消信号。用 `load(key)` 加载或重试，`cancel(key)` 取消分支及后代，`cancel()` 取消全部。`loadedKeys`、`loadingKeys` 和 `failedKeys` 分别表示成功、在途与可重试的分支，失败时应收起尚未完成的分支。参考[懒加载示例](../prism-library/src/examples/demos/tree-lazy-demo.vue)。

在 `setup` 中调用 [useTreeSearch](../../packages/ui/src/foundation/hierarchy.ts)，例如 `useTreeSearch(() => treeData.value)`。将 `query` 绑定搜索框、`results` 绑定 Ant `Tree` 的 `tree-data`，`expandedKeys` 双向绑定展开状态。父项命中保留整棵子树，子项命中保留原祖先和完整路径；清空关键词恢复常态展开，`reset()` 恢复初始展开。不修改原树，也不触发懒加载。选中或授权路径仍由页面持有。[树搜索示例](../prism-library/src/examples/demos/tree-search-demo.vue)、[左树右表](../prism-library/src/pages/template-tree-grid/index.vue)和[权限树](../prism-library/src/pages/template-permissions/index.vue)复用此逻辑；权限树筛选时只允许勾选可见末级，避免父项联动改动隐藏授权。

### 外部字段错误与远程选项

- 用 `matchFieldPath(member, fields, ['input'])` 在当前字段白名单中匹配外部路径。忽略大小写，优先完整路径，只剥离显式指定的前缀。`Input.Contacts[0].Email` 对应 `['contacts', 0, 'email']`，未知或歧义路径返回 `undefined`。将 `{ path, message }` 数组交给 `setErrors()`，由页面翻译可信错误码。不可编辑的字段进入摘要；聚焦跳过没有目标的自定义插槽，全部不可用时落到摘要。[字段定位示例](../prism-library/src/examples/demos/paged-query-issues-demo.vue)不清空未保存的草稿。
- [远程选项](http://localhost:3104/remote-select)使用官方 `Select`，不是新的选择器。本地搜索用 `option-filter-prop` 或 `filterOptions`；远程模式绑定 `show-search`、`:filter-option="false"`、`@search="search"`。`useRemoteOptions({ load, selected, resolve, source, pageSize, debounceMs })` 自动读取首页；`load({ keyword, page, pageSize, skip }, signal)` 返回 `{ items, hasMore }`。输入变更立即取消旧请求，默认防抖 250ms；`nextPage()` 按键去重追加，`retry()` 保留选择并重试失败页。
- `selected` 回调读取页面持有的键，`resolve(keys, signal)` 批量补齐标签；组合函数返回的 `selected` 与候选 `options` 独立。`labelFailure` 时可调用 `resolveSelected()`，不会丢弃原键。参见[按 ID 回填](../prism-library/src/examples/demos/remote-select-label-demo.vue)如何用 `label-in-value` 与 `useOptionLabel()` 在语言切换时保留 `0` 等键。来源标识变化会清除旧缓存，是否重置选择由业务决定。示例是可取消的本地样本，不代表用户接口提供搜索或按编号回填。

## 输入框交互约定

[输入框示例](http://localhost:3104/input)直接使用 Ant Input：

- 搜索在 `@press-enter` 中排除输入法组词再提交去空白的值。需要同步清除搜索记录时，使用 `:value` 和单个 `@update:value` 处理输入及所有清空方式，不与 `v-model:value` 重复绑定同一事件。
- 编辑字段分开保存已确认值和草稿，解除只读后聚焦。Enter 或「完成」保存，Esc 或「取消」恢复上次保存值并回焦。编辑时先处理本层按键，不误关预览弹窗。
- 显隐按钮用 `aria-controls` 指向输入框，用 `aria-pressed` 表达显示状态。失焦前不把未完成输入标为错误，失焦后用 `aria-invalid` 和 `aria-describedby` 关联错误说明，修正后即时更新。

### 选择器与日期弹层

- [本地格式搜索](../prism-library/src/examples/demos/select-search-demo.vue)按中英文标签和业务键筛选。首次键入或粘贴时，Ant Select 可能先触发 `search` 再展开。只在 `dropdownVisibleChange(false)` 时重置筛选词，不重置选中值。输入法组词期间（`isComposing` 或键码 `229`），在 `@input-key-down` 阻止按键冒泡，不取消输入法默认操作，避免 Enter 误选或 Esc 误关下拉。
- [会议室时段](../prism-library/src/examples/demos/select-loading-demo.vue)初始直接提供上午选项。切换时清空已选房间，`useRemoteOptions` 根据 `source` 清掉旧候选并中止上次查询，`mockDelay` 接收同一个取消信号。缓存停用时取消等待，返回时只重启被打断的最后一次查询；已查完的时段保留结果和选择，卸载后不再恢复。`loading` 只表示进度，列表用 `notFoundContent` 区分查询中与搜索无匹配。
- [单日](../prism-library/src/examples/demos/date-picker-booking-demo.vue)和[区间](../prism-library/src/examples/demos/date-picker-week-demo.vue)选择器通过 `open` 跟踪各自日历的展开状态。面板打开时只阻止 Esc 冒泡，让 Ant 自行取消本次选择；不能根据输入框是否仍有焦点判断面板是否打开。
- 预约在打开面板或恢复缓存时刷新本地日历的今天至今天加 13 天，两端都可选；原预约超出新范围时清空并提示。周报每次打开从空草稿开始，避免新起日和上次结束日提前组成区间。选完两端或使用快捷项才更新已提交结果，取消恢复原范围。

## 首批基础组件

基础控件直接从 `ant-design-vue` 导入，无二次封装。参考[双语 API](../prism-library/src/examples/api.ts)和[可运行示例](../prism-library/src/examples/demos/)。

| 组件 | 官方绑定方式 |
| --- | --- |
| Input、InputNumber、Textarea、Select、TreeSelect、Cascader、DatePicker、RadioGroup | `v-model:value`；允许清空时使用支持该属性的控件的 `allow-clear` |
| Checkbox、Switch | `v-model:checked` |
| Button | `type="primary"` 控制外观，`html-type="submit"` 控制表单行为 |
| Modal、Drawer | `v-model:open`；需要关闭守卫时使用受控 `:open`，由业务决定是否关闭 |
| Pagination | `v-model:current`、`v-model:page-size`，变化事件接收页码和每页条数 |
| Spin、Empty、Alert、Tag | 分别用于加载、空状态、页内提示和标签 |
| Descriptions、Skeleton | 详情区分空值、0 和 false；首次加载提供骨架，刷新时保留旧数据 |
| Tabs、Breadcrumb、Dropdown、Tooltip | 分区、层级路径、局部操作、补充说明；使用可聚焦触发器，不替代宿主导航 |
| Tree | 稳定键、受控勾选和半选。禁用范围及实际权限以业务契约为准 |
| Steps、Timeline、Progress | 分步导航、时间记录与进度；结果未知时不推断成功，由页面提供恢复动作 |
