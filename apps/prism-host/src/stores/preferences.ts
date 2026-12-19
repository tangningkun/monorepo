import { defineStore, persistedRef } from '@prism/stores';

export const TIME_ZONES: readonly string[] = [
    'America/New_York',
    'Europe/London',
    'Asia/Shanghai',
    'Asia/Tokyo',
    'Asia/Seoul',
];

export const usePreferencesStore = defineStore('host.preferences', () => {
    const storage = () => localStorage;
    const timeZone = persistedRef<string>('Asia/Shanghai', {
        key: 'prism:zone',
        storage,
        // Intl 只能使用有效的 IANA 名称，旧偏好也须经过校验。
        parse: (raw) => (TIME_ZONES.includes(raw) ? raw : undefined),
    });
    const isSidebarCollapsed = persistedRef<boolean>(false, {
        key: 'prism:collapsed',
        storage,
        parse: (raw) => (raw === '1' ? true : raw === '0' ? false : undefined),
        serialize: (value) => (value ? '1' : '0'),
    });
    return { timeZone, isSidebarCollapsed };
});
