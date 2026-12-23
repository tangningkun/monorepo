const zh = {
    title: '微应用诊断',
    summary: '只显示当前账号可访问的来源。重新检测只读取清单，不会重载应用。',
    idle: '未挂载',
    version: '注册协议',
    mount: '挂载状态',
    probe: '清单检测',
    duration: '响应耗时',
    runtime: '清单可用，但运行时、入口资源或应用挂载失败。检查 JS、CSS 和跨域配置后刷新重试。',
    reason: {
        online: '在线',
        network: '服务不可达。请检查开发进程、入口地址、网络和跨域设置。',
        timeout: '清单请求超时。请检查服务响应时间和网络连接。',
        http: '清单请求失败。请检查 HTTP 状态码和入口目录。',
        mime: '清单不是 JSON 响应。请检查 MIME 类型和 HTML 回退规则。',
        json: '清单 JSON 无效。请检查文件内容是否完整。',
        protocol: '注册协议版本或应用名称不匹配。请核对 version 和 name。',
        registration: '注册信息无效。请检查标题、默认页、路径和分组。',
    },
};

const en: typeof zh = {
    title: 'Micro app diagnostics',
    summary: 'Only sources available to this account are shown. Checking manifests does not reload apps.',
    idle: 'Not mounted',
    version: 'Registration protocol',
    mount: 'Mount status',
    probe: 'Manifest check',
    duration: 'Response time',
    runtime:
        'The manifest is available, but the runtime, app assets or mount failed. Check JS, CSS and CORS, then reload.',
    reason: {
        online: 'Online',
        network: 'Service unreachable. Check the dev server, entry URL, network and CORS.',
        timeout: 'Manifest timed out. Check service latency and connectivity.',
        http: 'Manifest request failed. Check the HTTP status and entry directory.',
        mime: 'Expected JSON. Check the MIME type and HTML fallback rules.',
        json: 'Invalid JSON. Check that the manifest is complete.',
        protocol: 'Registration protocol or app name mismatch. Check version and name.',
        registration: 'Invalid registration. Check the title, default page, paths and groups.',
    },
};

export const diagnostics = { 'zh-CN': zh, en };
