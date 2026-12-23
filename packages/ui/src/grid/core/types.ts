export type RowKey = string | number;
export type FieldName<T> = Extract<keyof T, string>;
export type RowIdentity<T> =
    { [F in FieldName<T>]-?: T[F] extends RowKey ? F : never }[FieldName<T>] | ((row: Readonly<T>) => RowKey);
export type Scalar = string | number | boolean | null;
export type GridEditor = 'text' | 'number' | 'checkbox';

export interface GridColumnState {
    id: string;
    width?: number;
    visible?: boolean;
    /** null 代表显式取消固定，序列化布局时不能与未配置混淆。 */
    fixed?: 'left' | 'right' | null;
}

export interface ColumnBase extends GridColumnState {
    title: string;
    minWidth?: number;
    maxWidth?: number;
    sortable?: boolean;
    searchable?: boolean;
    filterable?: boolean;
    resizable?: boolean;
    reorderable?: boolean;
    exportable?: boolean;
    cellSlot?: string;
    align?: 'left' | 'center' | 'right';
    editable?: boolean;
    required?: boolean;
    editor?: GridEditor;
}

/** 字段列的格式化函数跟随字段类型，计算列和操作列不写回数据。 */
export type GridColumn<T extends object> = ColumnBase & {
    validate?: (value: unknown, draft: Readonly<Partial<T>>) => string | undefined;
} & (
        | {
              [F in FieldName<T>]: { field: F; format?: (value: T[F], row: Readonly<T>) => string; value?: never };
          }[FieldName<T>]
        | {
              field?: never;
              value?: (row: Readonly<T>) => Scalar;
              format?: (value: Scalar, row: Readonly<T>) => string;
          }
    );

export type GridFilter =
    | { column: string; op: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains'; value: Scalar }
    | { column: string; op: 'in'; values: readonly Scalar[] }
    | { column: string; op: 'between'; values: readonly [Scalar, Scalar] }
    | { column: string; op: 'isNull' }
    | { op: 'and' | 'or'; items: readonly GridFilter[] };
export interface SortItem {
    column: string;
    direction: 'asc' | 'desc';
}
export interface SummarySpec {
    id: string;
    column: string;
    op: 'count' | 'sum' | 'avg' | 'min' | 'max';
    scope: 'page' | 'filtered' | 'group';
}
export interface GridQuery {
    page: number;
    pageSize: number;
    search: string;
    filter?: GridFilter;
    sort: readonly SortItem[];
    groupBy: readonly SortItem[];
}
export interface GridRequest {
    query: Readonly<GridQuery>;
    searchColumns: readonly string[];
    summaries: readonly SummarySpec[];
}
export interface GridResult<T> {
    rows: readonly T[];
    total: number;
    summaries?: Readonly<Record<string, Scalar>>;
}
export type GridLoad<T> = (request: GridRequest, signal: AbortSignal) => Promise<GridResult<T>>;
export type GridSource<T> = { rows: readonly T[]; load?: never } | { rows?: never; load: GridLoad<T> };
export interface GridEditing<T> {
    mode: 'row' | 'cell' | 'popup' | 'batch';
    allowAdd?: boolean;
    allowUpdate?: boolean;
    allowDelete?: boolean;
    createRow?: () => Partial<T>;
}
export type GridChange<T> =
    | { type: 'insert'; clientId: string; draft: Partial<T> }
    | { type: 'update'; key: RowKey; original: Readonly<T>; patch: Partial<T> }
    | { type: 'remove'; key: RowKey; original: Readonly<T> };
export interface GridIssue<T> {
    changeIndex: number;
    field?: FieldName<T>;
    message: string;
}
export type SaveResult<T> =
    | { ok: true; inserted: readonly { clientId: string; row: T }[]; updated: readonly T[]; removed: readonly RowKey[] }
    | { ok: false; issues: readonly GridIssue<T>[] };
export type GridSave<T> = (changes: readonly GridChange<T>[], signal: AbortSignal) => Promise<SaveResult<T>>;
export interface GridVirtual {
    /** 数据行可视高度（px），不含吸顶表头、边框和横向滚动条。 */
    height: number;
    rowHeight: number;
    overscan?: number;
}
export interface GridExportOptions {
    format?: 'csv';
    scope: 'page' | 'selected' | 'filtered';
    columns?: readonly string[];
}
export interface GridSelectionChange {
    keys: RowKey[];
    added: RowKey[];
    removed: RowKey[];
}
