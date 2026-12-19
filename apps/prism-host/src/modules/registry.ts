import type { ApplicationRegistration, ModuleInfo, PageGroup } from '@prism/micro';
import { pageSections, sortByOrder } from '@prism/micro/registration';

export interface ModuleSource {
    order?: number;
    /** 首次打开工作区时将此模块的默认页固定到标签栏。 */
    pinned?: boolean;
    name: string;
    entry: string;
    enabled?: boolean;
    basePath?: string;
    legacyBasePath?: string;
    defaultPage?: string;
}

export type ModuleDefinition = ModuleSource & ApplicationRegistration;
export type Source = ModuleSource & ModulePaths;

export interface ModulePaths {
    basePath: string;
    legacyBasePath?: string;
}

/** 已注册的公开页面；key 跨语言稳定，path 用于导航和恢复校验。 */
export interface ShellPage {
    group?: string;
    order?: number;
    key: string;
    path: string;
    title: string;
    titleEn: string;
    icon: string;
    pinned: boolean;
}

interface ShellModuleBase extends Omit<ModuleInfo, 'entry'>, ModulePaths {
    titleEn: string;
    pages: ShellPage[];
    groups?: readonly PageGroup[];
    hasCatalog: boolean;
}

export interface MicroModule extends ShellModuleBase {
    kind: 'micro';
    entry: string;
}

export interface HostModule extends ShellModuleBase {
    kind: 'host';
}

export type ShellModule = MicroModule | HostModule;

/** 按完整路径段匹配，防止 /tasks 误激活 /tasks-old。 */
export function matchesPath(basePath: string, pathname: string) {
    return pathname === basePath || pathname.startsWith(`${basePath}/`);
}

export function canonicalModulePath(pathname: string, modules: readonly ModulePaths[]) {
    for (const { basePath, legacyBasePath } of modules) {
        const legacy = legacyBasePath && matchesPath(legacyBasePath, pathname);
        if (!legacy && !matchesPath(basePath, pathname)) {
            continue;
        }
        const suffix = pathname.slice(legacy ? legacyBasePath.length : basePath.length);
        // 组件示例已从工作台迁出；旧书签和登录回跳均保留原页面。
        if (
            basePath === '/workbench' &&
            /^\/(controls|icons)\/?$/.test(suffix) &&
            modules.some((item) => item.basePath === '/library')
        ) {
            return `/library${suffix.replace(/\/$/, '')}`;
        }
        return legacy && suffix === '/' ? basePath : basePath + suffix;
    }
}

const relativePath = /^[\w-]+(\/[\w-]+)*$/;

/**
 * 解析公开页面并生成默认地址。未提供清单的应用保留原有模块级导航。
 * @throws 清单存在歧义或非法相对路径时拒绝注册，避免宿主与子应用各选一个默认页。
 */
function resolvePages(definition: ModuleDefinition, basePath: string) {
    const { name, catalog, title, titleEn = title, icon = 'grid', pinned = false } = definition;
    const home = catalog?.pages.find((page) => page?.id === catalog.defaultId);
    if (catalog && (!home || (definition.defaultPage !== undefined && definition.defaultPage !== home.path))) {
        throw new Error(`${name} 的 defaultId 无效或与 defaultPage 不一致`);
    }
    const suffix = home?.path ?? definition.defaultPage;
    const path = suffix ? `${basePath}/${suffix}` : basePath;
    const ids = new Set<string>();
    const paths = new Set<string>();
    const groupIds = new Set<string>();
    if (catalog?.groups !== undefined && !Array.isArray(catalog.groups)) {
        throw new Error(`${name} 的 groups 必须是数组`);
    }
    for (const group of catalog?.groups ?? []) {
        validateItem(group, groupIds);
    }
    const pages = catalog?.pages.map((page) => {
        validateItem(page, ids);
        if (
            typeof page.path !== 'string' ||
            !relativePath.test(page.path) ||
            paths.has(page.path) ||
            (page.group !== undefined && !groupIds.has(page.group))
        ) {
            throw new Error(`${name} 的页面 ID、标题或路径非法或重复：${page.id} (${page.path})`);
        }
        paths.add(page.path);
        return {
            key: `${name}:${page.id}`,
            group: page.group,
            order: page.order,
            path: `${basePath}/${page.path}`,
            title: page.title,
            titleEn: page.titleEn || page.title,
            icon: page.icon ?? icon,
            pinned: pinned && page === home,
        };
    }) ?? [{ key: name, path, title, titleEn, icon, pinned }];
    return {
        path,
        pages: pageSections<ShellPage>(pages, catalog?.groups).flatMap((item) => item.pages),
        groups: catalog?.groups,
        hasCatalog: !!catalog,
        titleEn,
        icon,
    };
}

/** 构建期只解析受信任的入口，禁用项既不进入产物也不发起探测。 */
export function resolveSources<T extends ModuleSource>(definitions: readonly T[]) {
    const names = new Set<string>();
    const prefixes = new Map<string, string>();
    const sources: (T & ModulePaths)[] = [];

    for (const definition of definitions) {
        const { name, basePath = `/app/${name}`, legacyBasePath, defaultPage = '', order } = definition;
        if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) || names.has(name) || name === 'prism-system') {
            throw new Error(`模块 name 非法或重复：${name}`);
        }
        names.add(name);
        if (definition.enabled === false) {
            continue;
        }
        if ((order !== undefined && !Number.isFinite(order)) || (defaultPage && !relativePath.test(defaultPage))) {
            throw new Error(`${name} 的 order 或 defaultPage 不合法`);
        }
        for (const [field, prefix] of Object.entries({ basePath, legacyBasePath })) {
            if (prefix === undefined) {
                continue;
            }
            if (['/login', '/system'].some((path) => matchesPath(path, prefix)) || !/^(\/[a-z0-9_-]+)+$/.test(prefix)) {
                throw new Error(`${name} 的 ${field} 不合法：${prefix}`);
            }
            for (const [existing, owner] of prefixes) {
                if (matchesPath(existing, prefix) || matchesPath(prefix, existing)) {
                    throw new Error(`${name} 与 ${owner} 的路由前缀冲突：${prefix}、${existing}`);
                }
            }
            prefixes.set(prefix, name);
        }
        const entry = new URL(definition.entry);
        if (
            !['http:', 'https:'].includes(entry.protocol) ||
            entry.username ||
            entry.password ||
            entry.search ||
            entry.hash
        ) {
            throw new Error(`${name} 的 entry 必须是 HTTP(S) 目录地址`);
        }
        if (!entry.pathname.endsWith('/')) {
            entry.pathname += '/';
        }
        sources.push({ ...definition, entry: entry.href, basePath });
    }
    return sortByOrder(sources);
}

function validateDisplay(item: { title: string; titleEn?: string; icon?: string }) {
    if (
        !item ||
        typeof item.title !== 'string' ||
        !item.title.trim() ||
        (item.titleEn !== undefined && typeof item.titleEn !== 'string') ||
        (item.icon !== undefined && typeof item.icon !== 'string')
    ) {
        throw new Error('注册信息的标题或图标无效');
    }
}

function validateItem(item: PageGroup, ids: Set<string>) {
    validateDisplay(item);
    if (
        typeof item.id !== 'string' ||
        !/^[\w-]+$/.test(item.id) ||
        ids.has(item.id) ||
        (item.order !== undefined && !Number.isFinite(item.order))
    ) {
        throw new Error('注册信息的 ID 重复或顺序无效');
    }
    ids.add(item.id);
}

function registerModule(definition: ModuleDefinition & ModulePaths): MicroModule {
    validateDisplay(definition);
    const { name, title, description, descriptionEn, entry, basePath, legacyBasePath, catalog } = definition;
    if (
        typeof description !== 'string' ||
        (descriptionEn !== undefined && typeof descriptionEn !== 'string') ||
        (catalog !== undefined && (!catalog || !Array.isArray(catalog.pages) || typeof catalog.defaultId !== 'string'))
    ) {
        throw new Error(`${name} 的描述或路由清单无效`);
    }
    return {
        kind: 'micro',
        name,
        title,
        description,
        descriptionEn,
        entry,
        basePath,
        legacyBasePath,
        ...resolvePages(definition, basePath),
    };
}

/** 只提取协议允许的展示字段，远端数据不能改变入口、路径前缀、顺序或标签固定策略。 */
export function parseRegistration(source: Source, data: unknown) {
    if (
        !data ||
        typeof data !== 'object' ||
        !('version' in data) ||
        data.version !== 1 ||
        !('name' in data) ||
        data.name !== source.name
    ) {
        throw new Error(`${source.name} 注册协议或名称不匹配`);
    }
    const { title, titleEn, description, descriptionEn, icon, catalog } = data as ApplicationRegistration & {
        version: 1;
    };
    return registerModule({ ...source, title, titleEn, description, descriptionEn, icon, catalog });
}

export function createRegistry(definitions: readonly ModuleDefinition[]) {
    const modules = resolveSources(definitions).map(registerModule);
    return { modules, defaultPath: modules[0]?.path };
}
