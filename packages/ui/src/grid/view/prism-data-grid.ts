import { camelize, Comment, defineComponent, Fragment, h, isVNode, shallowRef, Text, type Component } from 'vue';
import GridColumn from './prism-data-grid-column.vue';
import GridBody from './grid-body.vue';

const FLAGS = new Set([
    'sortable',
    'searchable',
    'filterable',
    'resizable',
    'reorderable',
    'visible',
    'exportable',
    'editable',
    'required',
]);

/** 展开默认插槽中的 Fragment 和布尔属性；遇到非声明列节点时拒绝生成配置。 */
function readColumns(nodes: readonly unknown[]): Record<string, unknown>[] {
    const columns: Record<string, unknown>[] = [];
    for (const node of nodes) {
        if (!isVNode(node) || node.type === Comment || (node.type === Text && !String(node.children).trim())) {
            continue;
        }
        if (node.type === Fragment && Array.isArray(node.children)) {
            columns.push(...readColumns(node.children));
            continue;
        }
        if (node.type !== GridColumn) {
            throw new Error('Use PrismDataGridColumn in the default grid slot');
        }
        const column: Record<string, unknown> = {};
        for (const [name, value] of Object.entries(node.props ?? {})) {
            const prop = camelize(name);
            if (prop !== 'key') {
                column[prop] = FLAGS.has(prop) && value === '' ? true : value;
            }
        }
        columns.push(column);
    }
    return columns;
}

/** 在渲染期间读取声明列，保留 v-if、v-for 与多语言的依赖追踪；模型和事件按原样转发。 */
export default defineComponent({
    name: 'PrismDataGrid',
    inheritAttrs: false,
    /** 通过代理转发内部表格的公开方法，渲染时若同时传入 columns 和默认插槽则抛错。 */
    setup(_, { attrs, slots, expose }) {
        const bodyRef = shallowRef<Record<string, unknown>>();
        expose(
            new Proxy(
                {},
                {
                    get: (_, key) => bodyRef.value?.[String(key)],
                    has: (_, key) => !!bodyRef.value && key in bodyRef.value,
                },
            ),
        );
        return () => {
            if (attrs.columns !== undefined && slots.default) {
                throw new Error('Specify grid columns either as props or as children');
            }
            const columns = slots.default ? readColumns(slots.default()) : attrs.columns;
            return h(GridBody as Component, { ...attrs, ref: bodyRef, columns }, slots);
        };
    },
}) as unknown as typeof GridBody;
