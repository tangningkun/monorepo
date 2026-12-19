import { canonicalModulePath, type ModulePaths } from '../modules/registry';
import { homePage } from './home';

export function returnPath(target: unknown, modules: readonly ModulePaths[]) {
    if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//') || /[\\\t\r\n]/.test(target)) {
        return homePage.path;
    }
    const url = new URL(target, 'https://prism.invalid');
    const path = url.pathname === homePage.path ? homePage.path : canonicalModulePath(url.pathname, modules);
    return path ? path + url.search + url.hash : homePage.path;
}
