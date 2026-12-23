import { createApp, h, nextTick, shallowRef } from 'vue';
import { ConfigProvider } from 'ant-design-vue';
import {
    createQuery,
    initTheme,
    installI18n,
    PrismDataGrid,
    useAntConfig,
    type GridColumn,
    type GridQuery,
} from '@prism/ui';

interface RecordRow {
    id: number;
    team: number;
    name: string;
    [key: string]: string | number;
}

const fields = ['id', 'team', ...Array.from({ length: 9 }, (_, i) => `metric${i}`), 'name'];
const columns: GridColumn<RecordRow>[] = fields.map((field) => ({
    id: field,
    field,
    title: field,
    searchable: true,
    sortable: true,
}));
const rows = Object.freeze(
    Array.from({ length: 10_000 }, (_, id) =>
        Object.freeze({
            id,
            team: id % 17,
            name: id % 2 ? 'east' : 'west',
            ...Object.fromEntries(fields.slice(2, -1).map((key, i) => [key, (id * (i + 3)) % 997])),
        }),
    ),
);
const query = shallowRef(
    createQuery({
        pageSize: 50,
        sort: [
            { column: 'team', direction: 'asc' },
            { column: 'id', direction: 'desc' },
        ],
    }),
);
const root = document.querySelector<HTMLElement>('#app')!;

/** 从受控查询提交计时，等待 Vue 渲染及一次实际绘制机会；不包含输入、防抖和测试驱动往返。 */
async function measure(next: GridQuery) {
    const start = performance.now();
    query.value = next;
    await nextTick();
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    if (query.value === next) {
        root.dataset.elapsed = String(performance.now() - start);
        root.dataset.search = next.search;
    }
}

initTheme();
const app = createApp({
    /** 使用正式组件和主题，隔离样本与组件库业务路由。 */
    setup() {
        const config = useAntConfig();
        return () =>
            h(ConfigProvider, config.value, () =>
                h(PrismDataGrid<RecordRow>, {
                    rows,
                    columns,
                    rowKey: 'id',
                    query: query.value,
                    'onUpdate:query': measure,
                }),
            );
    },
});
installI18n(app);
app.mount(root);
