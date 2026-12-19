# 基础控件 API 与表单设计

[组件架构](./component-architecture.md) · [DataGrid 编辑](./data-grid.md#编辑与提交) · [分期验收](./development-plan.md)

**当前可用**　[@prism/ui](../../packages/ui/index.ts) 已导出 [19 组基础控件](#首批基础组件)、表单与[数据表格](./data-grid.md)。在[独立组件库](http://localhost:3104/controls)或[宿主组件库](http://localhost:3100/library/controls)查看 80 个交互示例、可复制的 Vue 源码和双语 API。

打开[独立表单页](http://localhost:3104/form)或[宿主表单页](http://localhost:3100/library/form)，可体验配置式新增、插槽编辑、联动加载、失败重试和表格增改。[示例数据](../prism-library/src/examples/demos/form-grid-demo.vue)只在本页内存中维护。

## 两种写法，一套字段机制

`SysUiForm` 管理模型、校验、提交和焦点；`SysUiFormItem` 管理标签、提示、错误及编辑器绑定。配置式适合批量生成的编辑页，自由组合适合有特殊布局和联动的页面。两种写法最终注册到**同一个表单实例**，不维护两套表单值。

### 字段与校验契约

以下为核心接口摘录。完整定义见[公共类型](../../packages/ui/form/core/types.ts)。模型使用普通对象、数组和原始值，为每条已注册路径提供初值。通过 `FormHandle<M>` 声明模板引用的类型。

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

下面以[任务模型](../../packages/mock/tasks.ts)为例。页面传入数据并负责持久化。字段定义与提交方式可参考[配置示例](../prism-library/src/examples/demos/form-create-demo.vue)和[保存示例](../prism-library/src/examples/demos/form-validation-demo.vue)。

```typescript
import { ref } from 'vue';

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
    <sys-ui-form v-model="task" :fields="fields" :columns="2" :submit-action="saveTask">
        <template #actions="{ submitting, reset }">
            <sys-ui-button native-type="submit" :loading="submitting">保存</sys-ui-button>
            <sys-ui-button @click="reset()">重置</sys-ui-button>
        </template>
    </sys-ui-form>
</template>
```

### 自由组合示例

同一页面改用下面的模板，不再传 `fields`。`control` 由字段生成，包含 `id`、`modelValue`、更新与失焦处理、禁用与只读状态以及错误关联。`v-bind="control"` 后不再额外绑定第二个 `v-model`。

```vue
<template>
    <sys-ui-form v-model="task" :submit-action="saveTask">
        <sys-ui-form-item path="title" label="任务名称" :rules="titleRules" v-slot="{ control }">
            <sys-ui-input v-bind="control" placeholder="例如：复核月报" />
        </sys-ui-form-item>
        <sys-ui-form-item path="done" label="已完成" v-slot="{ control }">
            <sys-ui-switch v-bind="control" />
        </sys-ui-form-item>
        <sys-ui-button native-type="submit">保存</sys-ui-button>
    </sys-ui-form>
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
| 方法 | `validate(paths?)`、`validateField(path)` 返回 `Promise<FieldIssue[]>`，空数组表示通过；`clearErrors(paths?)`、`setErrors(issues)`、`focus(path)`、`reset(next?)`、`submit()`、`cancel()`。 |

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

`model` 是完整快照，`activePaths` 是当前可提交的可见、启用且可编辑字段。保存适配器根据业务白名单和 `activePaths` 生成请求，不把隐藏值、计算列或系统字段整包提交。`dirtyPaths` 对比当前基线计算。无 `path` 的问题显示在表单摘要；有路径的错误由对应项展示，服务端字段名由页面转换为表单路径。

## 联动、校验与提交

1. **更新**：输入时仅复制变更路径上的对象，保留无关分支；中文输入法组合期间不提前提交或搜索。`required` 拒绝空串、纯空白、空数组、`null` 和 `undefined`，不把 `false` 或 `0` 当作缺失。必须勾选时单独设置 `value === true` 规则。
2. **联动**：先重新计算 `dependsOn` 关联的可见性、禁用和选项，再校验。如“城市”依赖“省份”，变更后中止旧选项请求，新列表确认原值无效时才清空；请求失败保留旧值、提示重试，未确认有效前阻止提交。拒绝循环依赖。隐藏或注销字段保留值、清除错误并停止校验；如需清空由页面明确修改模型。
3. **校验**：交互时按规则 `trigger` 或表单默认触发器执行；提交时强制运行全部活动字段的规则。字段内必填、同步规则先行，失败即停；其余异步规则按声明顺序执行。跨字段规则读取同一快照，例如结束日不得早于开始日。不同字段可以并行。每个字段维护序号和取消信号，旧结果不覆盖新输入；网络异常不等于校验通过。
4. **提交**：原生提交和 `submit()` 走同一入口；阻止重复点击，校验期间快照变化则取消本次提交。失败展开相关区域并聚焦第一个可操作的错误字段，错误不只用红色表示。请求中锁定当前快照，成功后回填并更新基线；业务错误保留输入、映射字段提示，可修正重试。
5. **重置与取消**：`reset()` 恢复基线、清除脏状态及错误；`reset(next)` 同时替换基线。`cancel()` 停止等待、恢复基线并通知父级；卸载只清理，不再向已销毁实例回写。中止客户端等待不代表服务端事务已回滚，结果未知时重新读取记录。

**动态字段配置**：注册或注销字段会使旧校验与提交失效。规则、依赖、可见性、禁用、只读或选项加载器变化时，同样取消旧任务并清除旧字段错误；旧异步结果不会按新配置回写。替换或移除 `loadOptions` 会中止旧选项请求，移除时还会清理动态选项缓存，恢复编辑器的静态选项。标签、提示和布局调整不直接触发这类行为失效。回归结果见[任务 A 验收记录](./parallel-a-forms.md#前端验收记录)。

**与表格的关系**　[表格编辑](./data-grid.md#编辑与提交)独立管理行草稿、字段校验和批量提交。弹窗表单在表格外编辑一条独立草稿，保存后按稳定行键更新列表。示例中的优先级通过 `#priority` 插槽绑定单选组。

## 首批基础组件

以下 **19 组控件已实现**。表格第一列是 `SysUiXxx` 的后缀，例如 [NumberInput](http://localhost:3104/number-input) 对应 `SysUiNumberInput` / `<sys-ui-number-input>`。详情见[双语 API 数据](../prism-library/src/examples/api.ts)和[可运行示例](../prism-library/src/examples/demos/)。

- 值控件使用 `v-model`，不受控时可用 `defaultValue` 初始化。用户提交不同值时依次发出 `update:modelValue`、`change(value)`，外部回填不重复触发。支持 `focus`、`blur`、`focus()`、`disabled`、`readonly`。启用 `clearable` 后清空按钮发出 `clear` 和对应空值；布尔控件不提供清空按钮。支持尺寸的基础控件默认 `md`，另有 `sm`、`lg`。
- [Option](../../packages/ui/core/types.ts) 用 `value: OptionKey` 标识，`OptionKey` 是字符串或数字，`0` 和 `'0'` 是不同键。`label` 为默认文案，英文优先使用 `labelEn`；可选 `disabled`、`children`、`leaf`。树和级联均支持按需加载。
- 对话框用 `v-model:open`，分页用 `v-model:page`、`v-model:page-size`。未绑定时可传 `defaultOpen`、`defaultPage`、`defaultPageSize`，只读取初值。详见[受控与非受控](./component-architecture.md#受控与非受控)。

| 控件 | 模型与关键属性 | 事件和插槽 | 交互与可访问性 |
| --- | --- | --- | --- |
| Button | `variant: primary / default / danger / text`，`nativeType: button / submit / reset`，默认 `button`；`loading`、`disabled` | `click`；默认内容、`#icon` | 原生按钮，Enter / Space 触发；忙碌时禁止重复操作，纯图标提供可访问名称 |
| Input | `string`，空值 `''`；`type: text / password / search`、`maxLength`、`placeholder` | `input`、`enter`；`#prefix`、`#suffix` | 组合输入结束后再确认；标签关联真实输入框，回车只提交一次 |
| Select | 单选 `OptionKey 或 null`，多选 `OptionKey[]`；`options`、`multiple`、`searchable`（默认 `true`）、`loading` | `search(text)`、`open-change`；`#option`、`#empty` | 按中文名、英文名或键值搜索，忽略大小写和首尾空格。方向键跳过禁用项，Enter 选中，Escape 收起。焦点仍在输入框时可直接键入新词重新搜索，中文输入法组词结束后再筛选。清空搜索不改变选择。用 `:searchable="false"` 关闭搜索。 |
| Checkbox | `boolean`，`indeterminate` 仅表示半选外观 | `change`；默认标签 | 原生复选框，Space 切换，半选可被读屏识别 |
| NumberInput | `number` 或 `null`；`min`、`max`、`step`（默认 1）、`precision` | `invalid(text)`；`#prefix`、`#suffix` | Enter 或失焦提交，非法或越界时保留草稿、模型不变；方向键步进，Esc 撤销草稿 |
| DatePicker | `DateValue` 为 `YYYY-MM-DD` 字符串、`[string, string]` 或 `null`；`range`、`min`、`max` | `open-change`；`#day`、`#footer` | 日期按日历日，不做 UTC 偏移；方向键移日，翻页键移月，区间选完第二个日期才按先后顺序提交 |
| Switch | `boolean`，`loading` | `change`；默认标签、`#checked`、`#unchecked` | `role=switch`、`aria-checked` 和固定标签，Space 切换，不只用颜色表示状态 |
| TreeSelect | `TreeSelectValue`：单选键或 `null`，多选键数组；`options`、`multiple`、`loadChildren`、`checkStrictly` | `expand`、`open-change`、`load-error`；`#node`、`#empty` | 左右展开收起，上下移动；`checkStrictly` 默认 `true`，多选时设为 `false` 仅联动已加载且可用的节点 |
| Cascader | `CascaderValue`：单选完整路径 `OptionKey[]`，多选路径数组 `OptionKey[][]`，空值 `[]`；`options`、`multiple`、`loadChildren` | `path-change`、`open-change`、`load-error`；`#option`、`#empty` | 左右切换层级，上下移动；导航路径变化即通知，选到叶节点后才提交完整路径 |
| Dialog | `v-model:open`、`title`（必填）、`width`（默认 480）、`closeOnMask`（默认 `true`）、`beforeClose(reason)` | `open`、`close(reason)`、`closed`、`close-error`；`#header`、默认内容、`#footer` | 模态对话框关联标题，Tab 在内部循环，Escape 也经过关闭守卫；关闭恢复焦点 |
| ConfirmDialog | `v-model:open`、`title`、`message`、`confirmText`、`cancelText`、`confirmAction` | `confirm`、`cancel`、`confirm-error`；默认说明、`#icon` | 复用 Dialog，破坏性操作默认聚焦取消；异步确认期间锁定，失败保持打开并提示 |
| Tag | `tone: neutral / primary / success / warning / danger`、`closable` | `close`；默认内容、`#icon` | 关闭由父级移除，关闭按钮可聚焦并说明关闭哪个标签 |
| Pagination | `page` 默认 1，`pageSize` 默认 20，`total` 必填；`pageSizes` 默认 `[10, 20, 50, 100]`，传 `[]` 隐藏选择器 | `change({ page, pageSize })`；`#total` | 容量变更回第 1 页，越界自动校正时发 `update:page`，不发 `change`；0 条时禁用翻页 |
| Empty | `description`、`compact` | `#image`、默认说明、`#actions` | 区分暂无数据与筛选无结果；重试或清空筛选由调用方提供真实按钮 |
| Loading | `active` 默认 `true`，`delay` 默认 0 毫秒，`text` 为提示文案，`blocking` 默认 `false` | 默认包裹内容、`#indicator` | 不传内容时显示行内提示；`delay` 只延迟显示，开启 `blocking` 后加载期间立即禁止操作 |
| [Drawer](http://localhost:3104/drawer) | `v-model:open`、`placement: left / right`、`width` 默认 420，其余沿用 Dialog | 复用 Dialog 的事件、标题、正文和 `#footer="{ close }"` | 关闭按钮、Esc、遮罩都经过守卫。关闭后恢复焦点 |
| [Message](http://localhost:3104/message) | `v-model:open`、`tone: info / success / error`、`closable`、`duration` 默认 3000 毫秒，0 持续显示 | 默认插槽，`close(reason)` | 消息在当前应用内展示。错误用 alert，其余用 status。停用或卸载清理计时器 |
| [RadioGroup 与 Radio](http://localhost:3104/radio-group) | 组绑定 `OptionKey 或 null`，`vertical` 控制纵向布局。单项提供 `value` 和 `disabled` | 组触发模型与焦点事件，选项插槽提供标签 | 方向键跳过禁用项，数字键和字符串键分别匹配 |
| [Textarea](http://localhost:3104/textarea) | `string`，`rows` 默认 4，支持 `maxLength`、`showCount`、`clearable` | `input`、`clear`、`change` | 回车换行，组词结束后更新，原生长度限制与计数一致 |

**异步边界**：`loadChildren(option, signal)` 返回子选项 Promise，已知叶节点可标记 `leaf: true`。`load-error(error, option, path)` 标明失败节点与路径。`beforeClose` 返回布尔值或 Promise，`false` 阻止内部关闭请求，异常触发 `close-error`；父级直接修改 `open` 不经过该守卫。`confirmAction(signal)` 成功后发 `confirm` 并请求关闭，不要在两处重复保存；失败触发 `confirm-error` 并保持打开。外部关闭、页面停用或卸载时会发送取消信号。
