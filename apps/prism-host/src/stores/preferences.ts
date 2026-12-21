import { defineStore, persistedRef } from '@prism/stores';

export const TIME_ZONES = ['America/New_York', 'Europe/London', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul'] as const;
type TimeZone = (typeof TIME_ZONES)[number];

export const usePreferencesStore = defineStore('host.preferences', () => {
    const storage = () => localStorage;
    const timeZone = persistedRef<TimeZone>('Asia/Shanghai', {
        key: 'prism:zone',
        storage,
        // Intl 只能使用有效的 IANA 名称，旧偏好也须经过校验。
        parse: (raw) => TIME_ZONES.find((zone) => zone === raw),
    });
    const isSidebarCollapsed = persistedRef<boolean>(false, {
        key: 'prism:collapsed',
        storage,
        parse: (raw) => (raw === '1' ? true : raw === '0' ? false : undefined),
        serialize: (value) => (value ? '1' : '0'),
    });
    return { timeZone, isSidebarCollapsed };
});
