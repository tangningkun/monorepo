import { canonicalModulePath, type ModulePaths } from '../modules/registry';
import { homePage } from './home';

/** 登录后仅回跳到首页或已知模块路径，保留查询串和锚点；无效目标回退到首页。 */
export function returnPath(target: unknown, modules: readonly ModulePaths[]) {
    if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//') || /[\\\t\r\n]/.test(target)) {
        return homePage.path;
    }
    const url = new URL(target, 'https://prism.invalid');
    const path = url.pathname === homePage.path ? homePage.path : canonicalModulePath(url.pathname, modules);
    return path ? path + url.search + url.hash : homePage.path;
}
