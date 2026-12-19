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
export const currentTarget = (route: Parameters<typeof resolveTarget>[0]) => resolveTarget(route, modules.value);
export const denied = (path: string) => isDenied(path, availableModules.value, modules.value);
export const hasOfflineAccess = computed(() =>
    sources.some(
        ({ name }) =>
            !onlineModules.value.some((module) => module.name === name) &&
            session.snapshot.value?.permissions.some((code) => code === name || code.startsWith(`${name}:`)),
    ),
);
export const pages = computed(() => modules.value.flatMap((item) => item.pages));
