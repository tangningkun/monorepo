import { computed } from 'vue';
import { session } from '../session';
import { createModuleAccess, isDenied, resolveTarget } from './access';
import { createDiscovery } from './discovery';
import { nativeModules } from './native';
import type { Source } from './registry';

declare const __MICRO_SOURCES__: Source[];
export const sources = __MICRO_SOURCES__;
const builtInModules = nativeModules(import.meta.env.VITE_SESSION_MODE);
export const routeSources = [...sources, ...builtInModules];
export const discovery = createDiscovery(sources);
export const { modules: onlineModules, isDiscovered, isDiscovering } = discovery;
const availableModules = computed(() => [...onlineModules.value, ...builtInModules]);
const filterModules = createModuleAccess();
export const modules = computed(() => filterModules(availableModules.value, session.snapshot.value?.permissions ?? []));
/** 按当前会话可见的页面解析路由，未匹配时不激活模块。 */
export const currentTarget = (route: Parameters<typeof resolveTarget>[0]) => resolveTarget(route, modules.value);
/** 对照可用目录与授权目录判断路径是否被拒绝，离线或未知模块不算无权访问。 */
export const denied = (path: string) => isDenied(path, availableModules.value, modules.value);
/** 在线时以实际可见目录为准；未取得清单时只按当前会话的应用或页面授权识别来源。 */
export const accessibleSources = computed(() =>
    sources.filter(({ name }) =>
        onlineModules.value.some((module) => module.name === name)
            ? modules.value.some((module) => module.name === name)
            : session.snapshot.value?.permissions.some((code) => code === name || code.startsWith(`${name}:`)),
    ),
);
export const hasOfflineAccess = computed(() =>
    accessibleSources.value.some(({ name }) => !onlineModules.value.some((module) => module.name === name)),
);
export const pages = computed(() => modules.value.flatMap((item) => item.pages));
