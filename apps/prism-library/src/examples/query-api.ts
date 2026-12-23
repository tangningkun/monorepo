import { entry, text, type Example } from './api-helpers';

const page = entry(
    'PageResult<T>',
    '{ items: readonly T[], hasMore: boolean }',
    '只返回本页与是否还有下一页，不推算总数。',
    'Return this page and an explicit continuation flag, never an estimated total.',
);
const size = entry('pageSize', 'number', '固定每页条数，必须为正安全整数。', 'Positive safe integer per page.', '20');
const retry = entry('retry', '() => void | Promise<void>', '重试失败的目标页。', 'Retry the failed target page.');
const next = entry(
    'nextPage',
    '() => void | Promise<void>',
    '有后续页且空闲时才读取。',
    'Read only when idle and more data exists.',
);

export const queryApi = {
    'remote-select': {
        component: 'Select · useRemoteOptions',
        usage: text(
            'Ant Select 开启 showSearch，远程模式设置 filterOption=false。用 useRemoteOptions(config) 管理检索、追加和独立标签回填，不接管业务值。',
            'Enable showSearch and disable filterOption on Ant Select. useRemoteOptions(config) coordinates searches, appends and label lookups without owning the value.',
        ),
        props: [
            entry(
                'load',
                '(query: OptionQuery, signal: AbortSignal) => Promise<PageResult<Option>>',
                '首次自动读取；加载器应转发取消信号。',
                'Loads on setup. Forward the cancellation signal.',
            ),
            entry(
                'selected',
                '() => OptionKey | readonly OptionKey[] | null | undefined',
                '读取页面持有的一个或多个键。',
                'Read the selected keys from the page.',
            ),
            entry(
                'resolve',
                '(keys, signal) => Promise<readonly Option[]>',
                '按键批量回填缺失标签，不修改候选。',
                'Resolve missing labels separately from results.',
            ),
            entry(
                'source',
                '() => unknown',
                '来源标识变化时清空候选、关键词和标签，重新读取。',
                'Changing the source key clears results, keyword and labels before reloading.',
            ),
            size,
            entry(
                'debounceMs',
                'number',
                '输入防抖毫秒数，0 表示即时读取。',
                'Search delay in ms; 0 runs immediately.',
                '250',
            ),
        ],
        events: [
            entry('search', 'string', '将 Ant search 事件绑定到 search(text)。', 'Bind Ant search to search(text).'),
        ],
        slots: [],
        methods: [
            entry(
                'search / reload',
                '(text: string) / ()',
                '新检索立即取消旧请求；刷新直接读取首页。',
                'Cancel obsolete requests immediately; reload starts at page one.',
            ),
            next,
            retry,
            entry(
                'resolveSelected',
                '() => Promise<void>',
                '重新读取未回填的选中键。',
                'Retry missing selected labels.',
            ),
        ],
        types: [
            entry(
                'OptionQuery',
                '{ keyword, page, pageSize, skip }',
                '关键词去除首尾空白，页码从 1 开始，偏移量从 0 开始。',
                'Trimmed keyword, one-based page and zero-based offset.',
            ),
            page,
            entry(
                'options / selected',
                'Ref<readonly Option[]>',
                '按键去重的检索结果与按选择顺序回显的选项；未找到时显示原键。',
                'Deduplicated matches and selected labels in model order, with raw keys as fallback.',
            ),
            entry(
                'loading / loadingMore / resolving / hasMore',
                'Ref<boolean>',
                '检索（含防抖）、追加、标签回填及续页状态。',
                'Searching (including debounce), appending, resolving and continuation flags.',
            ),
            entry(
                'failure / labelFailure',
                'Ref<{ error: unknown; page?: number } | undefined>',
                '读取错误含页码，回填错误独立报告。',
                'Read failures include a page; label failures are separate.',
            ),
        ],
    },
    'paged-query': {
        component: 'PrismForm · PrismDataGrid · usePagedQuery',
        usage: text(
            '有准确总数用 DataGrid 的 load；只有 hasMore 时使用 usePagedQuery(load, options)，把 items 传给 rows 并关闭表格内部分页。',
            'Use grid load with a real total. For hasMore only, call usePagedQuery(load, options), bind items to rows and disable grid paging.',
        ),
        props: [
            entry(
                'load',
                'PageLoader<T>',
                '接收 PageRequest 和 AbortSignal，按快照读取一页。',
                'Read one snapshot with PageRequest and AbortSignal.',
            ),
            size,
            entry(
                'appendBy',
                '(item: T) => string | number',
                '可选，按键顺序追加去重；省略时替换当前页。',
                'Optional stable key for sequential deduplicated appends. Omit to replace the page.',
            ),
            entry('paging', 'boolean', '外部分页时显式设为 false。', 'Set false for external paging.', 'true'),
        ],
        events: [
            entry(
                'submit / reset',
                'SubmitPayload / model',
                '由表单提交草稿或重置基线。',
                'Apply the form draft or reset to baseline.',
            ),
        ],
        slots: [entry('actions', '{ reset, submit, cancel, submitting }', '自定义查询操作。', 'Provide form actions.')],
        methods: [
            entry(
                'loadPage',
                '(page?: number) => Promise<void>',
                '调用一次首读。保留已加载记录，空末页最多向前补查一次。',
                'Call for the initial read. Keeps previous rows and corrects an empty last page once.',
            ),
            next,
            retry,
            entry(
                'cancel / clear',
                '() => void',
                '中止读取；clear 还会清空记录和错误。',
                'Abort reads. Clear also drops records and errors.',
            ),
            entry(
                'applyGridFilters',
                '(query, { search?, filter? }?) => GridQuery',
                '用完整筛选快照覆盖旧条件，省略即重置。',
                'Replace all filters or omit to reset them.',
            ),
            entry(
                'matchFieldPath',
                '(member, fields, prefixes?) => path | undefined',
                '匹配已注册路径；无法唯一定位时用 setErrors 显示摘要。',
                'Match registered paths. Use setErrors for summary fallback on missing or ambiguous paths.',
            ),
        ],
        types: [
            entry(
                'PageRequest',
                '{ page, pageSize, skip }',
                '页码从 1 开始，skip 为零基偏移量。',
                'One-based page, zero-based skip.',
            ),
            page,
            entry(
                'items / page / hasMore',
                'Refs',
                '仅在最新请求成功后一起更新。',
                'Updated together only for the latest successful read.',
            ),
            entry(
                'loading / loaded / failure',
                'Refs',
                '区分首次加载、刷新与失败，失败含目标页码和异常。',
                'Distinguish initial load, refresh and failure with target page and error.',
            ),
        ],
    },
} satisfies Record<string, Example>;
