import type { HostModule } from './registry';

const system: HostModule = {
    kind: 'host',
    name: 'prism-system',
    title: '系统管理',
    titleEn: 'System administration',
    description: '查看、新增和编辑当前租户的用户账号。',
    descriptionEn: 'Browse, create, and edit user accounts for the current tenant.',
    icon: 'users',
    basePath: '/system',
    path: '/system/users',
    hasCatalog: true,
    pages: [
        {
            // 保留既有页面标识，收藏、最近访问与标签无需迁移。
            key: 'prism-system:users',
            path: '/system/users',
            title: '用户管理',
            titleEn: 'Users',
            icon: 'users',
            pinned: false,
        },
    ],
};

/** 仅在 Arch 会话模式下将内置的系统管理模块加入宿主目录。 */
export function nativeModules(sessionMode: string | undefined): HostModule[] {
    return sessionMode === 'arch' ? [system] : [];
}
