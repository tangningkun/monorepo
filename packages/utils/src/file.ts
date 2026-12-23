import path from 'node:path';

/** 仅供 Node 脚本使用：从当前工作目录解析多个路径片段。 */
export function getRootPath(...dir: string[]) {
    return path.resolve(process.cwd(), ...dir);
}
/** 将单个相对目录转换为绝对路径，基准为当前工作目录。 */
export function pathResolve(dir: string) {
    return path.resolve(process.cwd(), '.', dir);
}
