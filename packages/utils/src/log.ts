/**
 * 警告日志
 * @param projectName 项目名称
 * @param msg 消息
 */
export function warn(projectName: string, msg: string) {
    console.warn(`[${projectName} warn]:${msg}`);
}
/**
 * 抛出带项目名前缀的异常；调用方负责捕获或向上层传递。
 * @param projectName 项目名称
 * @param msg 消息
 */
export function error(projectName: string, msg: string) {
    throw new Error(`[${projectName} error]:${msg}`);
}
