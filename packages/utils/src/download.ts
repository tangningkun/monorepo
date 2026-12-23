/** 浏览器端触发 Blob 下载；失败继续抛给调用方，临时 URL 始终安排释放。 */
export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    try {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
    } finally {
        // 浏览器需要先处理点击触发的下载，再释放临时 URL。
        setTimeout(() => URL.revokeObjectURL(url), 0);
    }
}

/** 下载 UTF-8 文本。导出 CSV 或 SVG 时由调用方指定文件名与 MIME 类型。 */
export function downloadText(text: string, filename: string, mime = 'text/plain;charset=utf-8') {
    downloadBlob(new Blob([text], { type: mime }), filename);
}
